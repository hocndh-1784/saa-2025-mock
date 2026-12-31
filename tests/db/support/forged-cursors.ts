// Cursors a client could forge. Every paged query must answer invalid_input for each.
export const forgedCursors: Array<[string, string]> = [
  ["not base64", "!!not-a-cursor!!"],
  ["base64 of the wrong shape", Buffer.from('{"t":"x"}').toString("base64")],
  ["base64 with a quote and an OR clause", Buffer.from(`{"t":"2020-01-01' or '1'='1","i":"x"}`).toString("base64")],
  ["raw SQL", "2025-12-03T10:00:00Z,' OR 1=1 --"],
  ["PostgREST syntax", "created_at.gt.2020-01-01"],
];
