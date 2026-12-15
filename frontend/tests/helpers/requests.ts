import type { Page } from "@playwright/test";

/**
 * Records state-changing requests (POST, PUT, PATCH, DELETE) whose URL matches a pattern.
 * Used to prove that a client-side validation error never reached the backend.
 */
export function recordWriteRequests(page: Page, urlPattern: RegExp): string[] {
  const writes: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" && urlPattern.test(request.url())) {
      writes.push(`${request.method()} ${request.url()}`);
    }
  });
  return writes;
}
