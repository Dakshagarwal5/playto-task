from django.conf import settings
from django.db import models


class PostLike(models.Model):
    """One like per user per post. Prevents double-like via DB constraint."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='post_likes',
    )
    post = models.ForeignKey(
        'posts.Post',
        on_delete=models.CASCADE,
        related_name='likes',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'post'],
                name='unique_user_post_like',
            ),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user_id} likes post {self.post_id}'


class CommentLike(models.Model):
    """One like per user per comment. Prevents double-like via DB constraint."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='comment_likes',
    )
    comment = models.ForeignKey(
        'posts.Comment',
        on_delete=models.CASCADE,
        related_name='likes',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'comment'],
                name='unique_user_comment_like',
            ),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.user_id} likes comment {self.comment_id}'
