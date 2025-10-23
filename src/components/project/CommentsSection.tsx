import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { MessageSquare, Send } from "lucide-react"
import { formatDistance } from "date-fns"
import { useAddComment } from "@/hooks/useComments"
import { useToast } from "@/hooks/use-toast"

interface CommentsSectionProps {
  projectId: string
  comments: Array<{
    id: string
    comment_text: string
    created_at: string
    user_id: string
    is_internal: boolean
  }>
}

export function CommentsSection({ projectId, comments }: CommentsSectionProps) {
  const [commentText, setCommentText] = useState("")
  const [isInternal, setIsInternal] = useState(false)
  const addComment = useAddComment()
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (!commentText.trim()) return

    try {
      await addComment.mutateAsync({
        projectId,
        commentText: commentText.trim(),
        isInternal,
      })
      
      setCommentText("")
      setIsInternal(false)
      
      toast({
        title: "Comment added",
        description: "Your comment has been posted",
      })
    } catch (error) {
      toast({
        title: "Failed to add comment",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" />
          Comments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Add Comment */}
        <div className="space-y-3">
          <Textarea
            placeholder="Add a comment..."
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            rows={3}
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Checkbox
                id="internal"
                checked={isInternal}
                onCheckedChange={(checked) => setIsInternal(checked as boolean)}
              />
              <Label htmlFor="internal" className="text-sm cursor-pointer">
                Internal comment
              </Label>
            </div>
            <Button
              onClick={handleSubmit}
              disabled={!commentText.trim() || addComment.isPending}
              size="sm"
              className="gap-2"
            >
              <Send className="h-4 w-4" />
              {addComment.isPending ? "Posting..." : "Post"}
            </Button>
          </div>
        </div>

        {/* Comments List */}
        {comments && comments.length > 0 ? (
          <div className="space-y-4 mt-6">
            {comments.map((comment) => (
              <div key={comment.id} className="border-l-2 border-muted pl-4 py-2">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <p className="text-sm whitespace-pre-wrap">{comment.comment_text}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      {formatDistance(new Date(comment.created_at), new Date(), { addSuffix: true })}
                    </p>
                  </div>
                  {comment.is_internal && (
                    <span className="text-xs bg-muted px-2 py-1 rounded">Internal</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">
            No comments yet. Be the first to comment!
          </p>
        )}
      </CardContent>
    </Card>
  )
}
