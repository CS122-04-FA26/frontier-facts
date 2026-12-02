import "@/styles/globals.css"
import { Navbar } from "@/components/navbar"

const title = 'Frontier Facts'
const description = "A positive, unified, and factual way to look at humanity's frontier technologies. Explore how the world generates electricity."

export const metadata = {
  title,
  description,
  openGraph: { title, description },
  twitter: { card: 'summary', title, description },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="font-a1">
        <Navbar />
        {children}
      </body>
    </html>
  )
}
