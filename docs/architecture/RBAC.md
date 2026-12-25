# RBAC — Role-Based Access Control

## Roles

| Role | Description |
|---|---|
| `member` | Club member, junior |
| `core` | Core team member |
| `lead` | Club lead (president/secretary) |
| `faculty` | Faculty coordinator |
| `admin` | System admin (dev + college admin) |

## Capabilities Matrix

| Capability | Member | Core | Lead | Faculty | Admin |
|---|---|---|---|---|---|
| Read club memory | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ask bot | ✅ | ✅ | ✅ | ✅ | ✅ |
| Create memory draft | ✅ | ✅ | ✅ | ✅ | ✅ |
| Approve memory | ❌ | ✅ | ✅ | ✅ | ✅ |
| Generate docs | ❌ | ✅ | ✅ | ✅ | ✅ |
| Approve docs | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage tasks | ❌ | ✅ | ✅ | ✅ | ✅ |
| Complete handover | ❌ | ❌ | ✅ | ✅ | ✅ |
| Manage users/roles | ❌ | ❌ | ❌ | ❌ | ✅ |
| View audit log | ❌ | ❌ | ❌ | ✅ | ✅ |
| View analytics | ❌ | ❌ | ✅ | ✅ | ✅ |

## Enforcement

- **RLS** in Supabase: `club_id` scoped. Member only sees own club.
- **Role check** in API middleware: `guard(req, capability)`.
- **Audit log**: every mutation writes `{user_id, action, resource, ts, before, after}`.

## Test queries (CI)

```
sql
-- Member should NOT see other club's memory
SET request.jwt.claims = '{"sub":"member1","role":"member"}';
SELECT count(*) FROM memory_items WHERE club_id = 'other_club';
-- Expected: 0

-- Core should approve memory
SET request.jwt.claims = '{"sub":"core1","role":"core"}';
UPDATE memory_items SET status='approved' WHERE id='mem1';
-- Expected: success
```