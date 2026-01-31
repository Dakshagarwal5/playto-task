from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Post, Comment

User = get_user_model()


def build_comment_tree(flat_comments, parent_id=None):
    """Build nested list from flat comment list. No extra queries."""
    return [
        {
            **c,
            'replies': build_comment_tree(flat_comments, parent_id=c['id']),
        }
        for c in flat_comments
        if c.get('parent_id') == parent_id
    ]


class UserBriefSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username']


class CommentSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True)
    liked_by_me = serializers.BooleanField(read_only=True)
    replies = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = [
            'id', 'post', 'parent', 'author', 'text', 'created_at',
            'like_count', 'liked_by_me', 'replies',
        ]
        read_only_fields = ['id', 'author', 'created_at']

    def get_replies(self, obj):
        # Used when we serialize a tree built in Python; children are in obj.reply_list
        if hasattr(obj, 'reply_list'):
            return CommentSerializer(obj.reply_list, many=True, context=self.context).data
        return []


class CommentTreeSerializer(serializers.Serializer):
    """Serializes comment tree built in view from flat list."""
    def to_representation(self, instance):
        # instance is a dict with id, author, text, like_count, liked_by_me, replies (nested list)
        return instance


class PostListSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True)
    liked_by_me = serializers.BooleanField(read_only=True)
    comment_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Post
        fields = [
            'id', 'author', 'text', 'created_at',
            'like_count', 'liked_by_me', 'comment_count',
        ]


class PostDetailSerializer(serializers.ModelSerializer):
    author = UserBriefSerializer(read_only=True)
    like_count = serializers.IntegerField(read_only=True)
    liked_by_me = serializers.BooleanField(read_only=True)
    comments = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id', 'author', 'text', 'created_at',
            'like_count', 'liked_by_me', 'comments',
        ]

    def get_comments(self, obj):
        # obj has prefetched comment_list (flat) with reply_list set on each for tree
        if not hasattr(obj, 'comment_list'):
            return []
        return CommentSerializer(obj.comment_list, many=True, context=self.context).data


class PostCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Post
        fields = ['text']

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)


class CommentCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Comment
        fields = ['post', 'parent', 'text']

    def create(self, validated_data):
        validated_data['author'] = self.context['request'].user
        return super().create(validated_data)
