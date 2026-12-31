"""Saved versions of the BRD and PRD: each save is frozen, and any saved version can be read and exported."""

import io

import pytest
from docx import Document
from sqlalchemy import select, true

from app.db.models import ArtifactSection, ArtifactType, Project, ProjectArtifact, ProjectArtifactSection, ProjectArtifactVersion
from app.db.session import get_session_factory
from app.services import artifact_studio_service as studio
from app.services import brd_service


def _seed(owner_id: int, code: str) -> tuple[int, int, int, str]:
    """
    A project with one artifact whose sections all hold text.
    Returns (project id, artifact id, id of the first section's template, that section's key).
    """
    with get_session_factory()() as db:
        project = Project(name="Claims Intake", description="Discovery for claims", owner_id=owner_id)
        db.add(project)
        db.flush()
        artifact_type = db.scalar(select(ArtifactType).where(ArtifactType.code == code))
        templates = list(
            db.scalars(
                select(ArtifactSection)
                .where(ArtifactSection.artifact_type_id == artifact_type.id, ArtifactSection.is_active == true())
                .order_by(ArtifactSection.sort_order)
            )
        )
        artifact = ProjectArtifact(
            project_id=project.id,
            artifact_type_id=artifact_type.id,
            status="DRAFT",
            current_version=0,
            title=f"Claims {code}",
            audience="Executive sponsor",
            scope="UK only",
            created_by=owner_id,
        )
        db.add(artifact)
        db.flush()
        for template in templates:
            db.add(
                ProjectArtifactSection(
                    project_artifact_id=artifact.id,
                    artifact_section_id=template.id,
                    current_content="- first text",
                    status="APPROVED",
                )
            )
        db.commit()
        return project.id, artifact.id, templates[0].id, templates[0].section_key


def _set_section(artifact_id: int, template_id: int, text: str) -> None:
    """Edits the live text of one section, as the editor's Save does."""
    with get_session_factory()() as db:
        row = db.scalar(
            select(ProjectArtifactSection).where(
                ProjectArtifactSection.project_artifact_id == artifact_id,
                ProjectArtifactSection.artifact_section_id == template_id,
            )
        )
        row.current_content = text
        db.commit()


def _delete_project(project_id: int) -> None:
    with get_session_factory()() as db:
        project = db.get(Project, project_id)
        if project is not None:
            db.delete(project)
            db.commit()


def _section_text(version: dict, key: str) -> str:
    return next(s["content"] for s in version["sections"] if s["section_key"] == key)


@pytest.mark.parametrize("code", ["BRD", "PRD"])
def test_each_save_is_frozen_and_every_saved_version_reads_back(make_user, code):
    owner = make_user("versions-owner")
    other = make_user("versions-other")
    project_id, artifact_id, template_id, key = _seed(owner.id, code)
    try:
        with get_session_factory()() as db:
            assert brd_service.save_new_version(db, owner.id, project_id, code=code)["version_number"] == 1

        _set_section(artifact_id, template_id, "- edited after v1")
        with get_session_factory()() as db:
            assert brd_service.save_new_version(db, owner.id, project_id, code=code)["version_number"] == 2

        # Edits made after a save change the live text, never the saved copy.
        _set_section(artifact_id, template_id, "- later, not saved")

        with get_session_factory()() as db:
            v1 = brd_service.get_version(db, owner.id, project_id, 1, code)
            v2 = brd_service.get_version(db, owner.id, project_id, 2, code)
            assert _section_text(v1, key) == "- first text"
            assert _section_text(v2, key) == "- edited after v1"
            assert v1["live"] is False and v2["live"] is False
            assert v2["meta"]["title"] == f"Claims {code}"
            assert v2["meta"]["audience"] == "Executive sponsor"
            assert v2["meta"]["description"] == "Discovery for claims"

            numbers = [v["version_number"] for v in brd_service.list_versions(db, owner.id, project_id, code)]
            assert numbers == [2, 1]

            with pytest.raises(Exception) as missing:
                brd_service.get_version(db, owner.id, project_id, 9, code)
            assert getattr(missing.value, "status_code", None) == 404

            with pytest.raises(Exception) as foreign:
                brd_service.get_version(db, other.id, project_id, 1, code)
            assert getattr(foreign.value, "status_code", None) == 404

            _, media, md = studio.export_version(db, owner.id, project_id, code, 1, "md", True, True)
            assert media.startswith("text/markdown")
            text = md.decode("utf-8")
            assert "first text" in text and "later, not saved" not in text and "edited after v1" not in text
            assert f"Claims {code}" in text.splitlines()[0]

            docx = studio.export_version(db, owner.id, project_id, code, 2, "docx", True, True)[2]
            word_text = "\n".join(p.text for p in Document(io.BytesIO(docx)).paragraphs)
            assert "edited after v1" in word_text and "later, not saved" not in word_text

            name, media, pdf = studio.export_version(db, owner.id, project_id, code, 2, "pdf", True, True)
            assert media == "application/pdf" and pdf.startswith(b"%PDF")
            assert "v2" in name

            artifact = db.get(ProjectArtifact, artifact_id)
            versions = studio._versions(db, artifact)  # noqa: SLF001 - the list the editor shows
            assert [(v["number"], v["isCurrent"]) for v in versions] == [(1, False), (2, True)]
    finally:
        _delete_project(project_id)


def test_a_current_version_without_a_snapshot_is_read_live(make_user):
    """Versions saved before snapshots existed: the current one is read from the sections."""
    owner = make_user("versions-legacy")
    project_id, artifact_id, template_id, key = _seed(owner.id, "BRD")
    try:
        with get_session_factory()() as db:
            brd_service.save_new_version(db, owner.id, project_id, code="BRD")
            db.query(ProjectArtifactVersion).filter(ProjectArtifactVersion.project_artifact_id == artifact_id).delete()
            db.commit()
        _set_section(artifact_id, template_id, "- live text")

        with get_session_factory()() as db:
            version = brd_service.get_version(db, owner.id, project_id, 1, "BRD")
            assert version["live"] is True and _section_text(version, key) == "- live text"

            _, _, md = studio.export_version(db, owner.id, project_id, "BRD", 1, "md", True, True)
            assert "live text" in md.decode("utf-8")
    finally:
        _delete_project(project_id)


def test_a_snapshot_saved_without_metadata_exports_with_the_project_name():
    """Snapshots from before the metadata was added: the project name stands in for the title."""
    version = {
        "sections": [{"section_key": "scope", "sort_order": 1, "title": "Scope", "status": "APPROVED", "content": "- In: EU"}],
        "meta": None,
    }
    draft = studio._version_draft(version, "BRD", {}, "Claims Intake")  # noqa: SLF001
    assert draft["title"] == "Claims Intake" and draft["sections"][0]["bullets"] == ["In: EU"]
    md = studio._export_md(studio._export_model(draft, [], True))  # noqa: SLF001
    assert md.startswith("# Claims Intake: Business Requirements Document\n")
    assert "- In: EU" in md
