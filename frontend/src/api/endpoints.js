//ALL backend endpoints live here. If a path or field name differs in your backend, fix it in this file only.
import client from './client';

//---------- auth ----------
export const loginReq = (identifier, password) =>client.post('/auth/login', { identifier, password });
export const registerReq = (username, email, password) =>
  client.post('/auth/register', { username, email, password });

//---------- posts ----------
export const getFeed = (sort, page, limit = 10) =>
  client.get('/posts', { params: { sort, page, limit } });
export const getPost = (id) => client.get(`/posts/${id}`);
export const createPost = (data) => client.post('/posts', data);
export const editPost = (id, data) => client.patch(`/posts/${id}`, data);
export const deletePost = (id) => client.delete(`/posts/${id}`);
export const getCommunityPosts = (communityId, page, limit = 10, sort = 'new') =>
  client.get(`/posts/community/${communityId}`, { params: { sort, page, limit } });

//---------- votes ----------
export const votePost = (postId, voteType) => client.put(`/posts/${postId}/vote`, { voteType });
export const removeVote = (postId) => client.delete(`/posts/${postId}/vote`);

//---------- comments ----------
export const getComments = (postId) =>
  client.get(`/posts/${postId}/comments`, { params: { limit: 100 } });
export const createComment = (postId, content, parentCommentId) =>
  client.post(`/posts/${postId}/comments`, { content, parentCommentId });
export const editComment = (postId, commentId, content) =>
  client.put(`/posts/${postId}/comments/${commentId}`, { content });
export const deleteComment = (postId, commentId) =>
  client.delete(`/posts/${postId}/comments/${commentId}`);

//---------- communities (paths are a guess: check communityRoutes.js) ----------
export const getCommunities = (q = '') =>client.get('/communities', { params: q ? { q } : {} });
export const getCommunity = (nameOrId) =>client.get(`/communities/${encodeURIComponent(nameOrId)}`);
export const getMyCommunities = () =>client.get('/communities/mine');
export const createCommunity = (data) =>client.post('/communities', data);
export const joinCommunity = (id) =>client.post(`/communities/${id}/join`);
export const leaveCommunity = (id) =>client.delete(`/communities/${id}/join`);
export const updateCommunity = (id, data) =>client.patch(`/communities/${id}`, data);
export const removeCommunityPost = (communityId, postId) =>client.delete(`/communities/${communityId}/posts/${postId}`);
export const removeCommunityComment = (communityId, commentId) =>client.delete(`/communities/${communityId}/comments/${commentId}`);
export const deleteCommunity = (id) => client.delete(`/communities/${id}`);

//---------- AI ----------
export const generateSummary = (postId) => client.post(`/ai/generate/${postId}`);

//---------- users ----------
export const getMyProfile = () =>client.get('/users/me');
export const getUserProfile = (id) =>client.get(`/users/${id}`);
export const updateProfile = (data) => client.put('/users/me', data);
export const searchUsers = (q) =>client.get('/users/search', { params: { q } });