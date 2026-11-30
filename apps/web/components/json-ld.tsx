/**
 * Renders a JSON-LD payload. Search engines read the script from anywhere in
 * the document, so this can sit inline next to the content it describes.
 *
 * `<` is escaped to `\u003c` so a value can never close the script tag early.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  )
}
