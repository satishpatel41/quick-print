---
name: quickprint-pdf
description: Use when processing PDFs, uploaded images, document previews, image-to-PDF conversion, page selection, image layout, rotation, or print-ready file generation in QuickPrint.
---
# QuickPrint PDF & Document Processing Skill

Design deterministic, safe document-processing workflows. Use server-side processing for authoritative output and pricing metadata.

## Supported MVP input
PDF, JPEG, PNG. Make limits configurable and document them. Reject unsupported, corrupted, password-protected, or oversized files with clear messages unless support is intentionally added.

## Processing pipeline
1. Validate upload and detect actual format.
2. Inspect dimensions, page count, orientation and basic metadata.
3. Normalize supported images and create a preview.
4. Apply user's file order, rotation, page selection, copies and layout settings.
5. Generate a print-ready PDF with defined page size and fit behavior.
6. Validate output by reopening it and checking page count/dimensions.
7. Store in private storage and expose only scoped access.

## Layout modes
- One image/document page per output page.
- 2-up or 4-up image layout for images, with consistent margins and gaps.
- Fit-to-page behavior without unintended clipping.
- Rotation and order adjustments.
- Preserve PDF page content where practical; avoid unnecessary rasterization of PDFs.

## Quality and edge cases
- Mixed orientation.
- Large images and memory constraints.
- Transparent images.
- Corrupted or mislabeled files.
- Duplicate uploads.
- Empty pages and page ranges.
- Copies and duplex options (represent them in job settings if actual PDF duplication isn't required).
- User preview may differ from printer margins; communicate any limitations.

## Safety
- Treat uploaded files as untrusted.
- Avoid shelling out to unsafe commands or executing embedded content.
- Use resource limits and processing timeouts.
- Do not log document contents.
- Test generated PDFs with representative files.
