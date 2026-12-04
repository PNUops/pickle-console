import { useQuery } from '@tanstack/react-query'
import { fetchAdminVm } from '../../api/queries'

// Global task and relay reads take a VM ID but no institution filter. Verify
// the institution context against the VM reference before using those APIs.
export function useVmOperationsTarget(vmId: string | undefined, orgId: string | undefined, reader: string) {
  const scoped = vmId != null && orgId != null
  const target = useQuery({
    queryKey: ['admin', 'vms', 'detail', vmId, { orgId: orgId ?? null, reader }],
    queryFn: () => fetchAdminVm(vmId!),
    enabled: scoped,
  })
  const ready = !scoped || target.isSuccess && target.data.id === vmId && target.data.orgId === orgId
  const pending = scoped && target.isPending
  return { ready, pending }
}
