from django.utils import timezone
from django.db.models import Count, Q, F, Value, IntegerField
from django.db.models.functions import Coalesce
from rest_framework import status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.contrib.auth import get_user_model

from apps.likes.models import PostLike, CommentLike

User = get_user_model()


class LeaderboardView(APIView):
    """
    Top 5 users by karma earned in the last 24 hours only.
    Karma: +5 per post like, +1 per comment like. Computed from Like activity, not stored.
    """
    def get(self, request):
        cutoff = timezone.now() - timezone.timedelta(hours=24)
        # Karma = earned when others like your post (+5) or comment (+1). Count likes ON user's posts/comments.
        qs = (
            User.objects
            .annotate(
                post_like_count=Coalesce(
                    Count(
                        'posts__likes',
                        filter=Q(posts__likes__created_at__gte=cutoff),
                        distinct=True,
                    ),
                    Value(0),
                    output_field=IntegerField(),
                ),
                comment_like_count=Coalesce(
                    Count(
                        'comments__likes',
                        filter=Q(comments__likes__created_at__gte=cutoff),
                        distinct=True,
                    ),
                    Value(0),
                    output_field=IntegerField(),
                ),
            )
            .annotate(
                karma_24h=F('post_like_count') * 5 + F('comment_like_count') * 1,
            )
            .order_by('-karma_24h')[:5]
        )
        data = [
            {'rank': i + 1, 'username': u.username, 'user_id': u.id, 'karma_24h': u.karma_24h}
            for i, u in enumerate(qs)
        ]
        return Response({'leaderboard': data})
