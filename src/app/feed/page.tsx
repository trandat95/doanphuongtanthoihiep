'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  Heart,
  MapPin,
  MessageCircle,
  MessageCircleHeart,
  Pin,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import AppLayout from '@/components/layout/AppLayout';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getPersonAvatar, getUnitAvatar } from '@/lib/avatars';
import { isOpsManagerRole } from '@/lib/geofence';
import { compressImageFileToWebp } from '@/lib/imageWebp';
import { normalizeVi } from '@/lib/textUtils';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import { useUnitsStore } from '@/store/unitsStore';
import type { SocialPostCategory, SocialPostM4 } from '@/types/m4';

const COMMENT_EMOTIONS = ['👍', '❤️', '👏', '🔥', '🎉', '😍', '💪', '🙌', '😊', '✨'];

const CATEGORIES: Array<'Tất cả' | SocialPostCategory> = [
  'Tất cả',
  'Hoạt động Chi đoàn',
  'Công trình Thanh niên',
  'Thiện nguyện - An sinh',
  'Chuyển đổi số',
  'Gương sáng ĐVTN',
  'Truyền thống & Văn hóa',
];

const CATEGORY_COLORS: Record<SocialPostCategory, string> = {
  'Hoạt động Chi đoàn': 'bg-sky-50 text-[#0056A3] border-sky-200',
  'Công trình Thanh niên': 'bg-teal-50 text-teal-800 border-teal-200',
  'Thiện nguyện - An sinh': 'bg-rose-50 text-rose-700 border-rose-200',
  'Chuyển đổi số': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Gương sáng ĐVTN': 'bg-amber-50 text-amber-800 border-amber-200',
  'Truyền thống & Văn hóa': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export default function FeedPage() {
  const { user } = useAuthStore();
  const unitOverrides = useUnitsStore((s) => s.unitOverrides);
  const {
    socialPosts,
    hydrateFromNhost,
    upsertSocialPost,
    deleteSocialPost,
    toggleLikeSocialPost,
    addCommentSocialPost,
  } = useM4Store();
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const canInteract = currentRole !== 'GUEST';
  const isOpsManager = isOpsManagerRole(currentRole);
  const actorCode = user?.code || 'GUEST';
  const actorUnit = user?.unitName || user?.name || actorCode;
  const actorName = user?.name || actorUnit;

  const [categoryFilter, setCategoryFilter] = useState<'Tất cả' | SocialPostCategory>('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);

  // Composer state
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] = useState<SocialPostCategory>('Hoạt động Chi đoàn');
  const [postLocation, setPostLocation] = useState('');
  const [postImage, setPostImage] = useState<string | undefined>(undefined);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const filteredPosts = useMemo(() => {
    const q = normalizeVi(searchQuery);
    return socialPosts.filter((p) => {
      if (categoryFilter !== 'Tất cả' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = normalizeVi(`${p.title} ${p.content} ${p.author_unit} ${p.author_name} ${p.location || ''}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [socialPosts, categoryFilter, searchQuery]);

  const totalLikes = useMemo(
    () => socialPosts.reduce((sum, p) => sum + p.likes.length, 0),
    [socialPosts]
  );
  const totalComments = useMemo(
    () => socialPosts.reduce((sum, p) => sum + p.comments.length, 0),
    [socialPosts]
  );

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await compressImageFileToWebp(file, 1080, 0.82);
      setPostImage(webp);
      showToast('Đã chọn ảnh sẵn sàng đăng bài', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đọc ảnh', 'warning');
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canInteract) {
      showToast('Vui lòng đăng nhập tài khoản Chi đoàn hoặc Cán bộ để đăng bài', 'warning');
      return;
    }
    if (!postTitle.trim() || !postContent.trim()) {
      showToast('Vui lòng nhập Tiêu đề và Nội dung chia sẻ', 'warning');
      return;
    }
    setPosting(true);
    try {
      const nowIso = new Date().toISOString();
      const newPost: SocialPostM4 = {
        id: `post_${Date.now()}`,
        author_code: actorCode,
        author_name: actorName,
        author_unit: actorUnit,
        author_role: currentRole,
        category: postCategory,
        title: postTitle.trim(),
        content: postContent.trim(),
        image_url: postImage,
        location: postLocation.trim() || undefined,
        likes: [],
        comments: [],
        is_pinned: false,
        created_at: nowIso,
        updated_at: nowIso,
      };
      upsertSocialPost(newPost);
      setPostTitle('');
      setPostContent('');
      setPostLocation('');
      setPostImage(undefined);
      setComposerExpanded(false);
      showToast('Đã đăng bài lên Mạng xã hội Chi đoàn!', 'success');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLike = (post: SocialPostM4) => {
    if (!canInteract) {
      showToast('Đăng nhập tài khoản Chi đoàn / Cán bộ để thả tim bài viết', 'info');
      return;
    }
    toggleLikeSocialPost(post.id, {
      code: actorCode,
      name: actorUnit,
    });
  };

  const handleSubmitComment = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!canInteract) {
      showToast('Đăng nhập tài khoản Chi đoàn / Cán bộ để bình luận', 'warning');
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;

    addCommentSocialPost(postId, {
      id: `cmt_${Date.now()}`,
      authorCode: actorCode,
      authorName: currentRole === 'CD' || currentRole === 'LD' ? actorUnit : `${actorName} (${currentRole === 'TT' || currentRole === 'BTV' ? 'QL Vận hành' : currentRole})`,
      authorRole: currentRole,
      content: text,
      createdAt: new Date().toISOString(),
    });
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    showToast('Đã gửi bình luận!', 'success');
  };

  return (
    <AppLayout pageTitle="Mạng xã hội Chi đoàn">
      <div className="max-w-4xl mx-auto w-full min-w-0 overflow-x-hidden space-y-5">
        {/* Hero Banner */}
        <section className="rounded-2xl bg-gradient-to-r from-[#0056A3] via-[#0068C3] to-[#0284C7] p-4 sm:p-6 text-white shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold mb-2">
                <MessageCircleHeart className="h-3.5 w-3.5" />
                Không gian Kết nối 55 Chi đoàn & Liên đội
              </div>
              <h2 className="text-lg sm:text-2xl font-bold leading-snug">
                Mạng xã hội Tuổi trẻ Tân Thới Hiệp
              </h2>
              <p className="text-xs sm:text-sm text-sky-100 mt-1">
                Nơi các Chi đoàn đăng tải tin hoạt động, mô hình hay, hình ảnh thiện nguyện — bấm vào tên Chi đoàn để xem Trang cá nhân &amp; Nhật ký hoạt động của đơn vị đó.
              </p>
              {canInteract && actorCode !== 'GUEST' && (
                <Link
                  href={`/unit-card?code=${encodeURIComponent(actorCode)}`}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 px-3 py-1.5 text-xs font-bold text-white transition-colors"
                >
                  Trang cá nhân Chi đoàn của tôi →
                </Link>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 shrink-0 text-center">
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-lg font-extrabold">{socialPosts.length}</p>
                <p className="text-[10px] text-sky-100">Bài viết</p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-lg font-extrabold">{totalLikes}</p>
                <p className="text-[10px] text-sky-100">Lượt thích</p>
              </div>
              <div className="rounded-xl bg-white/15 px-3 py-2">
                <p className="text-lg font-extrabold">{totalComments}</p>
                <p className="text-[10px] text-sky-100">Bình luận</p>
              </div>
            </div>
          </div>
        </section>

        {/* Post Composer Card */}
        {canInteract ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            {!composerExpanded ? (
              <div className="flex items-center gap-3">
                <AvatarBadge
                  name={actorUnit}
                  src={
                    getUnitAvatar(actorCode, unitOverrides[actorCode]?.avatarDataUrl) ||
                    getPersonAvatar(actorName)
                  }
                  size="md"
                />
                <button
                  type="button"
                  onClick={() => setComposerExpanded(true)}
                  className="flex-1 min-h-[44px] rounded-full border border-slate-200 bg-slate-50 px-4 text-left text-xs sm:text-sm text-slate-500 hover:bg-sky-50/50 hover:border-[#0056A3]/40 transition-colors"
                >
                  {actorUnit} ơi, hôm nay đơn vị có hoạt động gì nổi bật? Chia sẻ ngay...
                </button>
                <button
                  type="button"
                  onClick={() => setComposerExpanded(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0056A3] px-3.5 text-xs font-bold text-white hover:bg-[#004482] shrink-0"
                >
                  <Camera className="h-4 w-4" />
                  <span className="hidden sm:inline">Đăng bài</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleCreatePost} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <AvatarBadge
                      name={actorUnit}
                      src={
                        getUnitAvatar(actorCode, unitOverrides[actorCode]?.avatarDataUrl) ||
                        getPersonAvatar(actorName)
                      }
                      size="md"
                    />
                    <div>
                      <p className="text-xs sm:text-sm font-bold text-slate-900">{actorUnit}</p>
                      <p className="text-[11px] text-slate-500">{actorName}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setComposerExpanded(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="Tiêu đề bài viết / Hoạt động (VD: Chi đoàn KP 01 ra quân Chủ nhật Xanh)..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm font-semibold focus:border-[#0056A3] focus:bg-white outline-none"
                />

                <textarea
                  rows={3}
                  required
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Chia sẻ câu chuyện, cảm nghĩ, số ĐVTN tham gia hoặc lời mời giao lưu tới các Chi đoàn khác..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm focus:border-[#0056A3] focus:bg-white outline-none"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as SocialPostCategory)}
                    className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 outline-none"
                  >
                    {CATEGORIES.filter((c) => c !== 'Tất cả').map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <div className="relative">
                    <MapPin className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      placeholder="Địa điểm (tùy chọn)..."
                      className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-sky-300 bg-sky-50/70 px-3.5 text-xs font-semibold text-[#0056A3] hover:bg-sky-50">
                    <Camera className="h-4 w-4" />
                    <span>{postImage ? 'Đổi hình ảnh' : 'Chụp / Chọn ảnh hoạt động'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={posting}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#0056A3] px-5 text-xs sm:text-sm font-bold text-white hover:bg-[#004482] disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {posting ? 'Đang đăng...' : 'Đăng lên Bảng tin'}
                  </button>
                </div>

                {postImage && (
                  <div className="relative">
                    <img
                      src={postImage}
                      alt="Xem trước ảnh đăng bài"
                      className="max-h-60 w-full rounded-xl object-cover border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setPostImage(undefined)}
                      className="absolute right-2 top-2 rounded-full bg-slate-900/70 p-1.5 text-white hover:bg-slate-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </form>
            )}
          </section>
        ) : (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-700 font-medium">
              Bạn đang xem ở chế độ Khách. Đăng nhập bằng mã Chi đoàn / Cán bộ để đăng bài, thả tim và bình luận cùng 55 đơn vị.
            </span>
            <Link
              href="/login"
              className="rounded-xl bg-[#0056A3] px-4 py-2 font-bold text-white hover:bg-[#004482]"
            >
              Đăng nhập ngay
            </Link>
          </div>
        )}

        {/* Filter Chips & Search */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 min-h-[38px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#0056A3] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài viết, Chi đoàn..."
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none focus:border-[#0056A3]"
            />
          </div>
        </section>

        {/* Posts Feed */}
        <section className="space-y-4">
          {filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Chưa có bài viết nào phù hợp bộ lọc. Hãy là Chi đoàn đầu tiên chia sẻ hoạt động!
            </div>
          ) : (
            filteredPosts.map((post) => {
              const likesList = post.likes || [];
              const commentsList = post.comments || [];
              const likedByMe = likesList.some(
                (l) => (l.code || '').toUpperCase() === actorCode.toUpperCase()
              );
              const canDelete =
                isOpsManager || post.author_code.toUpperCase() === actorCode.toUpperCase();

              return (
                <article
                  key={post.id}
                  className="min-w-0 rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden"
                >
                  {/* Author Header */}
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            const src =
                              getUnitAvatar(post.author_code, unitOverrides[post.author_code]?.avatarDataUrl) ||
                              getPersonAvatar(post.author_name);
                            if (src) {
                              setLightboxImage({
                                src,
                                title: `${post.author_unit} • ${post.author_name}`,
                              });
                            }
                          }}
                          title="Bấm để phóng to avatar"
                          className="shrink-0 rounded-full hover:scale-105 transition-transform"
                        >
                          <AvatarBadge
                            name={post.author_unit}
                            src={
                              getUnitAvatar(post.author_code, unitOverrides[post.author_code]?.avatarDataUrl) ||
                              getPersonAvatar(post.author_name)
                            }
                            size="md"
                          />
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              href={`/unit-card?code=${encodeURIComponent(post.author_code)}`}
                              className="text-sm font-bold text-slate-900 hover:text-[#0056A3] hover:underline truncate"
                            >
                              {post.author_unit}
                            </Link>
                            {post.is_pinned && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <Pin className="h-2.5 w-2.5" />
                                Ghim
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                CATEGORY_COLORS[post.category] || 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {post.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Đăng bởi <strong>{post.author_name}</strong> •{' '}
                            {new Date(post.created_at).toLocaleString('vi-VN', {
                              timeZone: 'Asia/Ho_Chi_Minh',
                              day: '2-digit',
                              month: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {post.location ? ` • 📍 ${post.location}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {isOpsManager && (
                          <button
                            type="button"
                            onClick={() =>
                              upsertSocialPost({
                                ...post,
                                is_pinned: !post.is_pinned,
                              })
                            }
                            className={`rounded-lg p-2 text-xs transition-colors ${
                              post.is_pinned
                                ? 'bg-amber-100 text-amber-700'
                                : 'text-slate-400 hover:bg-slate-100'
                            }`}
                            title={post.is_pinned ? 'Bỏ ghim' : 'Ghim bài viết'}
                          >
                            <Pin className="h-4 w-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              deleteSocialPost(post.id);
                              showToast('Đã gỡ bài viết', 'info');
                            }}
                            className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Xóa bài viết"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Title & Content */}
                    <div className="space-y-1.5 min-w-0">
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug break-words [overflow-wrap:anywhere]">
                        {post.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                        {post.content}
                      </p>
                    </div>
                  </div>

                  {/* Post Image */}
                  {post.image_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({ src: post.image_url!, title: post.title })
                      }
                      className="block w-full bg-slate-100 border-y border-slate-100"
                    >
                      <img
                        src={post.image_url}
                        alt={post.title}
                        className="max-h-[420px] w-full object-cover hover:opacity-95 transition-opacity"
                      />
                    </button>
                  )}

                  {/* Like & Comment Stats */}
                  <div className="px-4 sm:px-5 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white shrink-0">
                        <Heart className="h-3 w-3 fill-current" />
                      </span>
                      <span className="truncate">
                        {likesList.length === 0
                          ? 'Chưa có lượt thích'
                          : likesList.length <= 2
                            ? likesList.map((l) => l.name || l.code).join(', ')
                            : `${likesList
                                .slice(0, 2)
                                .map((l) => l.name || l.code)
                                .join(', ')} và ${likesList.length - 2} đơn vị khác`}
                      </span>
                    </div>
                    <span className="shrink-0 font-medium text-slate-500">
                      {commentsList.length} bình luận
                    </span>
                  </div>

                  {/* Interactive Action Bar (Mobile-friendly 44px touch targets) */}
                  <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleToggleLike(post)}
                      className={`flex min-h-[44px] items-center justify-center gap-2 text-xs sm:text-sm font-semibold transition-colors ${
                        likedByMe
                          ? 'text-rose-600 bg-rose-50/50'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${likedByMe ? 'fill-rose-600' : ''}`} />
                      <span>{likedByMe ? 'Đã thích' : 'Thích'}</span>
                    </button>
                    <a
                      href={`#comment-input-${post.id}`}
                      className="flex min-h-[44px] items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Bình luận</span>
                    </a>
                  </div>

                  {/* Comments Thread */}
                  <div className="bg-slate-50/70 p-4 sm:px-5 space-y-3">
                    {post.comments.length > 0 && (
                      <div className="space-y-2.5">
                        {post.comments.map((cmt) => {
                          const cmtAvatar =
                            getUnitAvatar(cmt.authorCode, unitOverrides[cmt.authorCode]?.avatarDataUrl) ||
                            getPersonAvatar(cmt.authorName);
                          return (
                            <div key={cmt.id} className="flex items-start gap-2.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (cmtAvatar) {
                                    setLightboxImage({ src: cmtAvatar, title: cmt.authorName });
                                  }
                                }}
                                title={cmtAvatar ? 'Bấm để phóng to avatar' : cmt.authorName}
                                className={`shrink-0 rounded-full mt-0.5 ${
                                  cmtAvatar ? 'hover:scale-110 transition-transform cursor-pointer' : 'cursor-default'
                                }`}
                              >
                                <AvatarBadge name={cmt.authorName} src={cmtAvatar} size="md" />
                              </button>
                              <div className="min-w-0 flex-1 rounded-2xl bg-white border border-slate-200/80 px-3.5 py-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-1">
                                  {cmt.authorCode && cmt.authorCode !== 'GUEST' ? (
                                    <Link
                                      href={`/unit-card?code=${encodeURIComponent(cmt.authorCode)}`}
                                      className="font-bold text-[#0056A3] hover:underline"
                                    >
                                      {cmt.authorName}
                                    </Link>
                                  ) : (
                                    <span className="font-bold text-slate-900">
                                      {cmt.authorName}
                                    </span>
                                  )}
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(cmt.createdAt).toLocaleString('vi-VN', {
                                      day: '2-digit',
                                      month: '2-digit',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </span>
                                </div>
                                <p className="text-slate-700 mt-0.5 leading-relaxed break-words [overflow-wrap:anywhere]">
                                  {cmt.content}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick Comment Emotions + Input */}
                    {canInteract && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-semibold text-slate-400 mr-1">
                          Cảm xúc nhanh:
                        </span>
                        {COMMENT_EMOTIONS.map((emo) => (
                          <button
                            key={emo}
                            type="button"
                            onClick={() =>
                              setCommentDrafts((prev) => ({
                                ...prev,
                                [post.id]: `${prev[post.id] || ''}${emo} `,
                              }))
                            }
                            className="h-7 w-7 rounded-full border border-slate-200 bg-white text-sm hover:scale-110 hover:border-sky-300 hover:bg-sky-50 transition-transform"
                            title={`Chèn cảm xúc ${emo}`}
                          >
                            {emo}
                          </button>
                        ))}
                      </div>
                    )}
                    <form
                      onSubmit={(e) => handleSubmitComment(e, post.id)}
                      className="flex items-center gap-2"
                    >
                      <input
                        id={`comment-input-${post.id}`}
                        type="text"
                        disabled={!canInteract}
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          canInteract
                            ? `Bình luận dưới tên ${currentRole === 'CD' || currentRole === 'LD' ? actorUnit : actorName}...`
                            : 'Đăng nhập để bình luận...'
                        }
                        className="min-h-[42px] flex-1 rounded-full border border-slate-200 bg-white px-4 text-xs sm:text-sm outline-none focus:border-[#0056A3] disabled:bg-slate-100"
                      />
                      <button
                        type="submit"
                        disabled={!canInteract || !(commentDrafts[post.id] || '').trim()}
                        className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full bg-[#0056A3] text-white hover:bg-[#004482] disabled:opacity-40"
                        aria-label="Gửi bình luận"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>

      {/* Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="max-w-3xl w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="max-h-[80vh] w-full rounded-2xl object-contain bg-black"
            />
            <p className="text-center text-xs sm:text-sm font-semibold text-white">
              {lightboxImage.title}
            </p>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
