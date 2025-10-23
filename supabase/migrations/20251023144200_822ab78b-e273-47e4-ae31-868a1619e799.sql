-- Enable users to insert their own comments
CREATE POLICY "project_comments_insert_policy"
ON public.project_comments
FOR INSERT
WITH CHECK (
  tenant_id IN (
    SELECT tenant_id
    FROM tenant_members
    WHERE user_id = auth.uid()
    AND active = true
    AND role IN ('Owner', 'Admin', 'User')
  )
  AND user_id = auth.uid()
);

-- Enable users to update their own comments
CREATE POLICY "project_comments_update_policy"
ON public.project_comments
FOR UPDATE
USING (
  tenant_id IN (
    SELECT tenant_id
    FROM tenant_members
    WHERE user_id = auth.uid()
    AND active = true
  )
  AND user_id = auth.uid()
);

-- Enable users to delete their own comments (or admins to delete any)
CREATE POLICY "project_comments_delete_policy"
ON public.project_comments
FOR DELETE
USING (
  user_id = auth.uid()
  OR tenant_id IN (
    SELECT tenant_id
    FROM tenant_members
    WHERE user_id = auth.uid()
    AND active = true
    AND role IN ('Owner', 'Admin')
  )
);