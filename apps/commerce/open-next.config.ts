import { defineCloudflareConfig } from '@opennextjs/cloudflare'

/**
 * OpenNext's defaults, without an incremental cache: every page reads the cart cookie, so nothing
 * is prerendered or revalidated.
 */
export default defineCloudflareConfig()
