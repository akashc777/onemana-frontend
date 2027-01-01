"use client"

import { useState } from "react"
import Link from "next/link"
import { Cable } from "./drawings"

/** The back of the box: each port is one fact about running it. Held to the product by installExpectation, backupLine and rivalClaims. */
const PORTS: { term: string; port: string; detail: string; href?: string; link?: string }[] = [
  { term: "Install", port: "net", detail: "One command on an Ubuntu or Debian server (Intel or AMD) with 4 GB of RAM. Allow 10 to 20 minutes the first time.", href: "/docs/installation", link: "Install guide" },
  { term: "Updates", port: "usb", detail: "One command. It refuses to start against a database it does not match." },
  { term: "Backups", port: "bays", detail: "One command switches on a backup every night, search included. Uploaded files are copied only if you ask." },
  { term: "Company sign-in", port: "key", detail: "SAML, OIDC, LDAP and SCIM. These come with a licence." },
  { term: "Moving from Slack", port: "wide", detail: "There's an importer, and a bridge between channels. Slack apps, workflows and huddles stay behind." },
]

export function Back() {
  const [us, setUs] = useState(false)
  return (
    <div className="hm-back">
      <Cable d="M0 0 C -60 0 -96 -34 -150 -30 C -230 -24 -300 44 -1400 10" className="hm-back-cable" />
      <ul>
        {PORTS.map((p) => (
          <li key={p.term} className="hm-port" data-port={p.port}>
            <span aria-hidden="true" className="hm-socket"><i /><i /><i /><i /></span>
            <h3>{p.term}</h3>
            <p>{p.detail} {p.href && <Link href={p.href} className="whitespace-nowrap">{p.link}</Link>}</p>
          </li>
        ))}
        <li className="hm-port hm-power">
          <button type="button" role="switch" aria-checked={us} aria-label="OneCamp Cloud runs it" className="hm-switch" onClick={() => setUs(!us)}>
            <span aria-hidden="true">You</span><span aria-hidden="true">Us</span>
          </button>
          <h3>Who runs it</h3>
          <p aria-live="polite">{us ? <>OneCamp Cloud runs it for you, and a hosted tool may suit you better. <Link href="/pricing" className="whitespace-nowrap">See Cloud</Link></> : "You do: it is your server. Nobody wants that job? Flip the switch."}</p>
        </li>
      </ul>
    </div>
  )
}
