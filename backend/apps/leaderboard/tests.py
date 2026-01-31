"""
Test leaderboard: karma in last 24h only, computed from Like activity (not stored on User).
"""
from django.test import TestCase, override_settings
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.posts.models import Post, Comment
from apps.likes.models import PostLike, CommentLike

User = get_user_model()


class Leaderboard24hTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.u1 = User.objects.create_user('alice', 'alice@test.com', 'pass')
        self.u2 = User.objects.create_user('bob', 'bob@test.com', 'pass')
        self.u3 = User.objects.create_user('charlie', 'charlie@test.com', 'pass')
        # Post by alice, comment by bob
        self.post = Post.objects.create(author=self.u1, text='Hello')
        self.comment = Comment.objects.create(post=self.post, author=self.u2, text='Hi')

    def test_leaderboard_counts_only_last_24h(self):
        # Bob likes Alice's post -> Alice gets +5 karma. Charlie likes Bob's comment -> Bob gets +1.
        now = timezone.now()
        PostLike.objects.create(user=self.u2, post=self.post)
        CommentLike.objects.create(user=self.u3, comment=self.comment)

        resp = self.client.get('/api/leaderboard/')
        self.assertEqual(resp.status_code, 200)
        leaderboard = resp.json()['leaderboard']
        self.assertGreaterEqual(len(leaderboard), 1)
        usernames = [e['username'] for e in leaderboard]
        karmas = {e['username']: e['karma_24h'] for e in leaderboard}
        self.assertIn('alice', usernames)
        self.assertIn('bob', usernames)
        self.assertEqual(karmas['alice'], 5)
        self.assertEqual(karmas['bob'], 1)

    def test_leaderboard_excludes_older_than_24h(self):
        # Create a like with created_at > 24h ago; it must not count.
        PostLike.objects.create(user=self.u2, post=self.post)
        PostLike.objects.filter(post=self.post).update(
            created_at=timezone.now() - timedelta(hours=25)
        )

        resp = self.client.get('/api/leaderboard/')
        self.assertEqual(resp.status_code, 200)
        leaderboard = resp.json()['leaderboard']
        karmas = {e['username']: e['karma_24h'] for e in leaderboard}
        # Alice's post like is 25h old, so her karma_24h should be 0
        self.assertEqual(karmas.get('alice', 0), 0)
