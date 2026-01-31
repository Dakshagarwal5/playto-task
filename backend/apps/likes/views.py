from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db import transaction
from django.db import IntegrityError
from django.shortcuts import get_object_or_404

from apps.posts.models import Post, Comment
from apps.likes.models import PostLike, CommentLike


class PostLikeView(APIView):
    """Like a post. Idempotent: 200 if created, 200 if already liked (no double karma)."""
    def post(self, request, post_id):
        if not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        post = get_object_or_404(Post, pk=post_id)
        try:
            with transaction.atomic():
                PostLike.objects.create(user=request.user, post=post)
        except IntegrityError:
            return Response({'detail': 'Already liked.', 'liked': True}, status=status.HTTP_200_OK)
        return Response({'detail': 'Liked.', 'liked': True}, status=status.HTTP_201_CREATED)

    def delete(self, request, post_id):
        if not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        post = get_object_or_404(Post, pk=post_id)
        deleted, _ = PostLike.objects.filter(user=request.user, post=post).delete()
        return Response(
            {'detail': 'Unliked.', 'liked': False},
            status=status.HTTP_200_OK if deleted else status.HTTP_200_OK,
        )


class CommentLikeView(APIView):
    """Like a comment. Idempotent: 200 if created, 200 if already liked."""
    def post(self, request, comment_id):
        if not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        comment = get_object_or_404(Comment, pk=comment_id)
        try:
            with transaction.atomic():
                CommentLike.objects.create(user=request.user, comment=comment)
        except IntegrityError:
            return Response({'detail': 'Already liked.', 'liked': True}, status=status.HTTP_200_OK)
        return Response({'detail': 'Liked.', 'liked': True}, status=status.HTTP_201_CREATED)

    def delete(self, request, comment_id):
        if not request.user.is_authenticated:
            return Response({'detail': 'Authentication required.'}, status=status.HTTP_401_UNAUTHORIZED)
        comment = get_object_or_404(Comment, pk=comment_id)
        CommentLike.objects.filter(user=request.user, comment=comment).delete()
        return Response({'detail': 'Unliked.', 'liked': False}, status=status.HTTP_200_OK)
