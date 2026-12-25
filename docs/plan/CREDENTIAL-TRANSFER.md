# SIME — Credential Transfer & 2FA Handover

Complete this checklist every year when transferring SIME to the next core batch. **Never** send keys in plain WhatsApp messages or commit them to Git.

| Service | What to Transfer | Method | New Owner | Verified |
|---|---|---|---|---|
| **GitHub Repo** | Repo admin access (`anshumanhq/SIME`) | Settings → Collaborators | Incoming Lead | [ ] |
| **Supabase** | Org/project owner (`ohkjdidebtburktymzgj`) | Project Settings → Team | Incoming Lead | [ ] |
| **Vercel** | Project ownership + env vars | Project Settings → Members | Incoming Lead | [ ] |
| **Render** | Bot worker service + env vars | Workspace Members | Incoming DevOps | [ ] |
| **Google AI Studio** | Rotate `GEMINI_API_KEY` | Create new key, revoke old | Incoming Lead | [ ] |
| **Telegram Bot** | Transfer `@BotFather` ownership | `/mybots` → Transfer Ownership | Incoming Bot Owner | [ ] |
| **WhatsApp Cloud API** | Meta Business asset transfer | Business Settings → Users | Incoming Bot Owner | [ ] |
| **Upstash Redis** | Console access + rotate token | Team Invite + Reset Token | Incoming DevOps | [ ] |
| **Google Drive** | Shared club folder ownership | Share → Transfer Ownership | Incoming Lead | [ ] |

## Post-Transfer Rotation

1. Rotate `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `WHATSAPP_VERIFY_TOKEN`, and `AUTH_SECRET`.
2. Update rotated values in **Vercel**, **Render**, and local `.env.local` (never `.env.example`).
3. Confirm old lead's personal API keys are revoked.
4. Update the Lead role in Supabase `club_members` table.