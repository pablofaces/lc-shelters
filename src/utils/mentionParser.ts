/**
 * Utility functions for parsing and processing @mentions in comments
 */

export interface ParsedMention {
  type: 'user' | 'role' | 'tenant'
  value: string
  displayText: string
  startIndex: number
  endIndex: number
}

/**
 * Parse @mentions from comment text
 * Supports:
 * - @user:email@domain.com - Specific user by email
 * - @council - All council users on project
 * - @faces - All Faces users
 * - @admin - Faces admin users
 * - @surveyor - Assigned surveyor
 * - @architect - Assigned architect
 */
export function parseMentions(text: string): ParsedMention[] {
  const mentions: ParsedMention[] = []
  
  // Regex patterns for different mention types
  const patterns = [
    // User mention: @user:email@domain.com
    {
      regex: /@user:([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
      type: 'user' as const,
      getValue: (match: RegExpExecArray) => match[1],
      getDisplay: (match: RegExpExecArray) => `@${match[1]}`
    },
    // Role mentions: @council, @faces, @admin, @surveyor, @architect
    {
      regex: /@(council|faces|admin|surveyor|architect)\b/gi,
      type: 'role' as const,
      getValue: (match: RegExpExecArray) => match[1].toLowerCase(),
      getDisplay: (match: RegExpExecArray) => `@${match[1]}`
    }
  ]

  patterns.forEach(pattern => {
    let match: RegExpExecArray | null
    while ((match = pattern.regex.exec(text)) !== null) {
      mentions.push({
        type: pattern.type,
        value: pattern.getValue(match),
        displayText: pattern.getDisplay(match),
        startIndex: match.index,
        endIndex: match.index + match[0].length
      })
    }
  })

  // Sort by start index
  return mentions.sort((a, b) => a.startIndex - b.startIndex)
}

/**
 * Highlight mentions in text for display
 */
export function highlightMentions(text: string): string {
  const mentions = parseMentions(text)
  if (mentions.length === 0) return text

  let result = ''
  let lastIndex = 0

  mentions.forEach(mention => {
    // Add text before mention
    result += text.substring(lastIndex, mention.startIndex)
    
    // Add highlighted mention
    result += `<span class="mention mention-${mention.type}">${mention.displayText}</span>`
    
    lastIndex = mention.endIndex
  })

  // Add remaining text
  result += text.substring(lastIndex)

  return result
}

/**
 * Get list of mentioned user IDs and tenant IDs from parsed mentions
 */
export async function resolveMentions(
  mentions: ParsedMention[],
  projectId: string,
  supabase: any
): Promise<{
  userIds: string[]
  tenantIds: string[]
  roles: string[]
}> {
  const userIds: string[] = []
  const tenantIds: string[] = []
  const roles: string[] = []

  for (const mention of mentions) {
    if (mention.type === 'user') {
      // Look up user by email
      const { data: user } = await supabase
        .from('users')
        .select('id')
        .eq('email', mention.value)
        .single()
      
      if (user) userIds.push(user.id)
    } else if (mention.type === 'role') {
      roles.push(mention.value)
      
      // For specific roles, we can also resolve to tenant IDs
      if (mention.value === 'council') {
        // Get project's council tenant
        const { data: project } = await supabase
          .from('projects')
          .select('tenant_id')
          .eq('id', projectId)
          .single()
        
        if (project) tenantIds.push(project.tenant_id)
      } else if (mention.value === 'faces') {
        // Get Faces tenant
        const { data: facesTenant } = await supabase
          .from('tenants')
          .select('id')
          .eq('type', 'Faces')
          .limit(1)
          .single()
        
        if (facesTenant) tenantIds.push(facesTenant.id)
      }
    }
  }

  return { userIds, tenantIds, roles }
}

/**
 * Create mention records in database
 */
export async function createMentionRecords(
  commentId: string,
  mentions: ParsedMention[],
  projectId: string,
  supabase: any
): Promise<void> {
  const resolved = await resolveMentions(mentions, projectId, supabase)
  
  const mentionRecords = []

  // Create records for user mentions
  for (const userId of resolved.userIds) {
    mentionRecords.push({
      comment_id: commentId,
      mentioned_user_id: userId,
      mentioned_role: null,
      mentioned_tenant_id: null
    })
  }

  // Create records for tenant mentions
  for (const tenantId of resolved.tenantIds) {
    mentionRecords.push({
      comment_id: commentId,
      mentioned_user_id: null,
      mentioned_role: null,
      mentioned_tenant_id: tenantId
    })
  }

  // Create records for role mentions
  for (const role of resolved.roles) {
    mentionRecords.push({
      comment_id: commentId,
      mentioned_user_id: null,
      mentioned_role: role,
      mentioned_tenant_id: null
    })
  }

  if (mentionRecords.length > 0) {
    await supabase
      .from('comment_mentions')
      .insert(mentionRecords)
  }
}
