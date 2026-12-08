from app.services.answers.answer_review import group_evidence


def row(chunk_id, source_id, chunk_number, reason=None, source_title="Doc"):
    return {
        "chunk_id": chunk_id,
        "source_id": source_id,
        "source_title": source_title,
        "chunk_number": chunk_number,
        "page_number": 1,
        "chunk_text": f"text {chunk_id}",
        "evidence_reason": reason,
    }


def test_one_entry_per_chunk_keeps_every_distinct_reason():
    rows = [
        row(10, 1, 1, reason="Names the owner"),
        row(10, 1, 1, reason="Names the owner"),
        row(10, 1, 1, reason="Gives the deadline"),
    ]

    items = group_evidence(rows, set(), set())

    assert len(items) == 1
    assert items[0]["reasons"] == ["Names the owner", "Gives the deadline"]


def test_orders_by_source_then_chunk_number():
    rows = [
        row(30, 2, 1, source_title="B"),
        row(21, 1, 2, source_title="A"),
        row(20, 1, 1, source_title="A"),
    ]

    items = group_evidence(rows, set(), set())

    assert [item["chunk_id"] for item in items] == [20, 21, 30]


def test_cited_by_marks_proposal_and_approved_use():
    rows = [row(1, 1, 1), row(2, 1, 2), row(3, 1, 3)]

    items = {item["chunk_id"]: item for item in group_evidence(rows, {1, 2}, {2})}

    assert items[1]["cited_by"] == ["proposal"]
    assert items[2]["cited_by"] == ["proposal", "approved"]
    assert items[3]["cited_by"] == []


def test_blank_and_missing_reasons_are_ignored():
    rows = [row(5, 1, 1, reason=None), row(5, 1, 1, reason="   ")]

    items = group_evidence(rows, set(), set())

    assert items[0]["reasons"] == []


def test_no_rows_gives_no_items():
    assert group_evidence([], {1}, {1}) == []


def test_internal_sort_key_is_not_returned():
    items = group_evidence([row(1, 1, 1)], set(), set())

    assert "_order" not in items[0]
