from django.urls import path
from . import views

urlpatterns = [
    path('post/<int:post_id>/', views.PostLikeView.as_view(), name='post-like'),
    path('comment/<int:comment_id>/', views.CommentLikeView.as_view(), name='comment-like'),
]
