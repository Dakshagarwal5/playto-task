from django.urls import path, include

urlpatterns = [
    path('api/auth/', include('apps.users.urls')),
    path('api/posts/', include('apps.posts.urls')),
    path('api/likes/', include('apps.likes.urls')),
    path('api/leaderboard/', include('apps.leaderboard.urls')),
]
