This page covers OneCamp Cloud, the workspace we run for you, and says where the software itself differs. If you run OneCamp on your own server, where it stands, who can reach it and how it is backed up are up to you.

### The short version

- Each Cloud workspace has a server of its own, rented from OVHcloud.
- We are a company in Bengaluru, India. We hold an admin account on that server, so we can reach what is on it.
- Databases are backed up every night. Uploaded files are not.
- We hold no security certificate, such as SOC&nbsp;2 or ISO&nbsp;27001.
- We have not published a data processing agreement.

### Where your data is

Cloud servers are rented from OVHcloud. This page does not name the country yet, so if it matters to you, [ask us](mailto:support@onemana.dev) before you buy. The place is picked when a server is ordered, from the places we buy in.

Your messages and the databases are on that server. The web app your browser loads is served by Vercel. If you buy extra storage, your uploaded files move off the server into OVHcloud’s object storage.

### Who can read your data

We can. Our admin account on your server has full rights: we install updates and copy backups with it, and our system uses it to count the people in your workspace and to measure storage and load. It signs in with a key, and password sign-in to the server is switched off.

Our [privacy policy](/privacy-policy#onecamp-cloud) says when we may read what you wrote: when you ask for help, or to keep the service running and secure. If nobody outside your company may have that access, run OneCamp on your own server.

### Companies that touch data

- **OVHcloud:** the servers.
- **Vercel:** the web app of Cloud workspaces.
- **Cloudflare:** traffic.
- **Resend:** email.
- **Razorpay:** payments.

The same list is in our [privacy policy](/privacy-policy#who-else-handles-your-data), with what we keep about you ourselves.

### Data processing agreement

We have not published one. If you need one, [write to us](mailto:support@onemana.dev) before you buy.

### Backups

- **On Cloud:** every night, on the same server, and the newest seven are kept.
- **What they hold:** the databases. Uploaded files are left out, so keep your own copy of any file you cannot lose.
- **What they are for:** a bad change or a mistaken delete. They do not help if the server itself is lost.
- **Copies off the server:** your account page shows the date of the newest one, if copies are made for your workspace. They leave out uploaded files too.
- **Getting one back:** a restore is run on the server, so write to us.
- **On your own server:** nightly backups are off until you switch them on.

### When you stop paying

Your workspace stays up for 14 days after the paid time ends, so you can take your data out. An admin can export docs and boards from the app. After that we wipe the server by installing its system again, and delete any copies and extra storage kept off the server.

### Signing in

- Two-factor sign-in with an authenticator app, on every plan.
- Passkeys.
- Single sign-on (SAML and OpenID Connect), LDAP and SCIM are left out of the free plan.

### What is encrypted

- Traffic between you and your workspace goes over HTTPS.
- The keys of connected services, such as calendars and GitHub, are encrypted in the database.
- OneCamp does not encrypt messages and files on the server’s disk.

### Records and deletion

An audit log keeps what admins change. Each entry is tied to the one before it, so a later change to an old entry shows.

Deleting something hides it. Files and recordings are removed for good only after an admin switches that on.

### AI

Setting up a Cloud workspace also starts an AI model on that workspace’s server. An admin can block every outside AI address, and the block is checked each time a connection opens.

### Report a weakness

Write to [support@onemana.dev](mailto:support@onemana.dev) with “Security” in the subject. Say what you found and how to see it again. Please tell us before you tell others, and do not open anybody else’s data to prove it.
