export function handleError(error: any, status: number = 500): Response {
  const message = error?.message || String(error);

  console.error(
    `\n--- API ERROR ----------------------------------\n` +
      `Status : ${status}\n` +
      `Message: ${message}\n` +
      `Stack  : ${error?.stack || "No stack"}\n` +
      `-----------------------------------------------\n`
  );

  return new Response(JSON.stringify({ success: false, error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
