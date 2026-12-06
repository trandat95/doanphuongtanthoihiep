'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Camera,
  CheckCircle2,
  Heart,
  MapPin,
  MessageCircle,
  MessageCircleHeart,
  Pin,
  Send,
  Trash2,
  X,
  Calendar,
  ExternalLink,
} from 'lucide-react';
import AvatarBadge from '@/components/common/AvatarBadge';
import { getPersonAvatar, getUnitAvatar } from '@/lib/avatars';
import { isOpsManagerRole } from '@/lib/geofence';
import { compressImageFileToWebp } from '@/lib/imageWebp';
import { useAuthStore } from '@/store/authStore';
import { useM4Store } from '@/store/m4Store';
import { useToastStore } from '@/store/toastStore';
import { useUnitsStore } from '@/store/unitsStore';
import type { SocialPostCategory, SocialPostM4 } from '@/types/m4';

interface UnitProfileFeedProps {
  unitCode: string;
  unitName: string;
  unitAvatar?: string;
  compact?: boolean;
}

const COMMENT_EMOTIONS = ['👍', '❤️', '👏', '🔥', '🎉', '😍', '💪', '🙌', '😊', '✨'];

const POST_CATEGORIES: SocialPostCategory[] = [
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

export default function UnitProfileFeed({
  unitCode,
  unitName,
  unitAvatar,
  compact = false,
}: UnitProfileFeedProps) {
  const { user } = useAuthStore();
  const {
    socialPosts,
    submissions,
    tasks,
    gallery,
    hydrateFromNhost,
    upsertSocialPost,
    deleteSocialPost,
    toggleLikeSocialPost,
    addCommentSocialPost,
  } = useM4Store();
  const unitOverrides = useUnitsStore((s) => s.unitOverrides);
  const { showToast } = useToastStore();

  const currentRole = user?.role ?? 'GUEST';
  const canInteract = currentRole !== 'GUEST';
  const isOpsManager = isOpsManagerRole(currentRole);
  const actorCode = user?.code || 'GUEST';
  const actorUnit = user?.unitName || user?.name || actorCode;
  const actorName = user?.name || actorUnit;

  const isOwnProfile =
    canInteract && actorCode.toUpperCase() === unitCode.toUpperCase();
  const canPostOnWall = isOwnProfile || isOpsManager;

  const [subTab, setSubTab] = useState<'posts' | 'activities'>('posts');
  const [composerOpen, setComposerOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postCategory, setPostCategory] =
    useState<SocialPostCategory>('Hoạt động Chi đoàn');
  const [postLocation, setPostLocation] = useState('');
  const [postImage, setPostImage] = useState<string | undefined>(undefined);
  const [posting, setPosting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [lightboxImage, setLightboxImage] = useState<{
    src: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    void hydrateFromNhost();
  }, [hydrateFromNhost]);

  const unitPosts = useMemo(() => {
    const targetCode = unitCode.toUpperCase();
    return socialPosts.filter(
      (p) => (p.author_code || '').toUpperCase() === targetCode
    );
  }, [socialPosts, unitCode]);

  const unitActivities = useMemo(() => {
    const targetCode = unitCode.toUpperCase();
    const taskMap = new Map(tasks.map((t) => [t.id, t]));
    const subs = submissions
      .filter(
        (s) =>
          s.unit_code.toUpperCase() === targetCode &&
          (s.status === 'Hoàn thành' || s.status === 'Chờ duyệt')
      )
      .map((s) => {
        const t = taskMap.get(s.task_id);
        return {
          id: `sub_${s.id}`,
          title: t?.title || 'Nhiệm vụ Chi đoàn',
          date: s.updated_at || s.checkin_at || t?.deadline || '',
          status: s.status,
          attendees: s.attendees_count,
          note: s.note,
          image: s.photo_data_url,
          location: t?.event_location_name || '',
        };
      });

    const gal = gallery
      .filter((g) => (g.unit_code || '').toUpperCase() === targetCode)
      .map((g) => ({
        id: `gal_${g.id}`,
        title: g.title,
        date: g.activity_date,
        status: 'Đã lưu kho 2026',
        attendees: 0,
        note: g.impact_summary,
        image: g.image_url,
        location: g.location,
      }));

    return [...subs, ...gal];
  }, [submissions, tasks, gallery, unitCode]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const webp = await compressImageFileToWebp(file, 1080, 0.82);
      setPostImage(webp);
      showToast('Đã chọn ảnh sẵn sàng đăng lên tường Chi đoàn', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể đọc ảnh', 'warning');
    }
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPostOnWall) return;
    if (!postTitle.trim() || !postContent.trim()) {
      showToast('Vui lòng nhập tiêu đề và nội dung bài đăng.', 'warning');
      return;
    }
    setPosting(true);
    const nowIso = new Date().toISOString();
    const newPost: SocialPostM4 = {
      id: `post_${Date.now()}`,
      author_code: unitCode,
      author_name: actorName,
      author_unit: unitName,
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
    setComposerOpen(false);
    setPosting(false);
    showToast(`Đã đăng bài lên tường ${unitName} & Bảng tin chung!`, 'success');
  };

  const handleLike = (post: SocialPostM4) => {
    if (!canInteract) {
      showToast('Đăng nhập tài khoản Đoàn để thả tim bài viết.', 'warning');
      return;
    }
    toggleLikeSocialPost(post.id, {
      code: actorCode,
      name:
        currentRole === 'CD' || currentRole === 'LD'
          ? actorUnit
          : `${actorName} (${currentRole})`,
    });
  };

  const handleComment = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!canInteract) {
      showToast('Đăng nhập để bình luận động viên Chi đoàn.', 'warning');
      return;
    }
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    addCommentSocialPost(postId, {
      id: `cmt_${Date.now()}`,
      authorCode: actorCode,
      authorName:
        currentRole === 'CD' || currentRole === 'LD'
          ? actorUnit
          : `${actorName} (${currentRole === 'TT' || currentRole === 'BTV' ? 'QL Vận hành' : currentRole})`,
      authorRole: currentRole,
      content: text,
      createdAt: new Date().toISOString(),
    });
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    showToast('Đã gửi bình luận!', 'success');
  };

  return (
    <div className="space-y-4">
      {/* Sub-tabs Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-200 bg-white p-2 shadow-2xs">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSubTab('posts')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
              subTab === 'posts'
                ? 'bg-[#0056A3] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <MessageCircleHeart className="h-3.5 w-3.5" />
            Bài viết Mạng XH ({unitPosts.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('activities')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
              subTab === 'activities'
                ? 'bg-[#0056A3] text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Nhật ký Minh chứng ({unitActivities.length})
          </button>
        </div>

        <Link
          href="/feed"
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold text-[#0056A3] hover:bg-sky-50"
        >
          Bảng tin chung <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {subTab === 'posts' ? (
        <div className="space-y-4">
          {/* Inline Facebook-style Post Composer for Owner / Admin */}
          {canPostOnWall && (
            <div className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 shadow-2xs">
              {!composerOpen ? (
                <div className="flex items-center gap-2.5">
                  <AvatarBadge name={unitName} src={unitAvatar} size="sm" />
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className="flex-1 min-h-[40px] rounded-full border border-gray-200 bg-gray-50 px-4 text-left text-xs text-gray-500 hover:bg-sky-50/50 hover:border-[#0056A3]/40 transition-colors"
                  >
                    Đăng hoạt động mới lên tường {unitName}...
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerOpen(true)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[#0056A3] px-3 text-xs font-bold text-white hover:bg-[#004480] shrink-0"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span className={compact ? 'hidden' : 'hidden sm:inline'}>Đăng bài</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreatePost} className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="font-bold text-gray-900">
                      Đăng lên tường {unitName} ({unitCode})
                    </span>
                    <button
                      type="button"
                      onClick={() => setComposerOpen(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="Tiêu đề hoạt động..."
                    className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-3 font-semibold"
                  />
                  <textarea
                    rows={3}
                    required
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Chi đoàn đã làm gì hôm nay? Chia sẻ để các Chi đoàn khác cùng xem..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as SocialPostCategory)}
                      className="min-h-[38px] rounded-xl border border-gray-200 bg-gray-50 px-2.5"
                    >
                      {POST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={postLocation}
                      onChange={(e) => setPostLocation(e.target.value)}
                      placeholder="Địa điểm (tuỳ chọn)"
                      className="min-h-[38px] w-full rounded-xl border border-gray-200 bg-gray-50 px-2.5"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 font-semibold text-gray-700 hover:bg-gray-100">
                      <Camera className="h-3.5 w-3.5 text-[#0056A3]" />
                      <span>{postImage ? 'Đổi hình ảnh' : 'Thêm hình ảnh'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoSelect}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={posting}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0056A3] px-4 py-2 font-bold text-white hover:bg-[#004480] disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Đăng lên tường
                    </button>
                  </div>
                  {postImage && (
                    <div className="relative rounded-xl overflow-hidden border border-gray-200">
                      <img src={postImage} alt="Preview" className="max-h-48 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPostImage(undefined)}
                        className="absolute top-2 right-2 rounded-full bg-black/60 p-1 text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}

          {/* Profile Timeline Posts */}
          {unitPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-7 text-center text-xs text-gray-500 space-y-2">
              <MessageCircleHeart className="h-8 w-8 text-gray-300 mx-auto" />
              <p className="font-semibold text-gray-700">
                {unitName} chưa có bài đăng nào trên Mạng xã hội Chi đoàn.
              </p>
              <p>
                Khi Chi đoàn đăng bài trên <Link href="/feed" className="font-bold text-[#0056A3] underline">Mạng XH Chi đoàn</Link>, tất cả bài viết sẽ hiển thị tại trang cá nhân này.
              </p>
            </div>
          ) : (
            unitPosts.map((post) => {
              const likesList = post.likes || [];
              const commentsList = post.comments || [];
              const likedByMe = likesList.some(
                (l) => (l.code || '').toUpperCase() === actorCode.toUpperCase()
              );
              const canDelete =
                isOpsManager || (post.author_code || '').toUpperCase() === actorCode.toUpperCase();

              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-gray-200 bg-white shadow-2xs overflow-hidden"
                >
                  <div className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            const src =
                              unitAvatar ||
                              getUnitAvatar(post.author_code, unitOverrides[post.author_code]?.avatarDataUrl) ||
                              getPersonAvatar(post.author_name);
                            if (src) setLightboxImage({ src, title: `${post.author_unit} • ${post.author_name}` });
                          }}
                          title="Phóng to ảnh đại diện"
                          className="shrink-0 rounded-full hover:scale-105 transition-transform"
                        >
                          <AvatarBadge
                            name={post.author_unit}
                            src={
                              unitAvatar ||
                              getUnitAvatar(post.author_code, unitOverrides[post.author_code]?.avatarDataUrl) ||
                              getPersonAvatar(post.author_name)
                            }
                            size="md"
                          />
                        </button>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-sm font-bold text-gray-900">
                              {post.author_unit}
                            </span>
                            {post.is_pinned && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                <Pin className="h-2.5 w-2.5" /> Ghim
                              </span>
                            )}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                CATEGORY_COLORS[post.category] || 'bg-gray-100 text-gray-700'
                              }`}
                            >
                              {post.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-500">
                            {post.author_name} •{' '}
                            {new Date(post.created_at).toLocaleString('vi-VN', {
                              timeZone: 'Asia/Ho_Chi_Minh',
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                            {post.location ? ` • 📍 ${post.location}` : ''}
                          </p>
                        </div>
                      </div>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => {
                            deleteSocialPost(post.id);
                            showToast('Đã gỡ bài viết', 'info');
                          }}
                          className="rounded-lg p-1.5 text-gray-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa bài viết"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h4 className="text-sm sm:text-base font-bold text-gray-900 break-words [overflow-wrap:anywhere]">
                        {post.title}
                      </h4>
                      <p className="mt-1 text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere]">
                        {post.content}
                      </p>
                    </div>
                  </div>

                  {post.image_url && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({ src: post.image_url!, title: post.title })
                      }
                      className="block w-full bg-gray-100 border-y border-gray-100"
                    >
                      <img
                        src={post.image_url}
                        alt={post.title}
                        className="max-h-[360px] w-full object-cover hover:opacity-95"
                      />
                    </button>
                  )}

                  {/* Like & Comment summary */}
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />
                      {likesList.length} lượt thích
                    </span>
                    <span>{commentsList.length} bình luận</span>
                  </div>

                  <div className="grid grid-cols-2 divide-x divide-gray-100 border-b border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleLike(post)}
                      className={`flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                        likedByMe
                          ? 'text-rose-600 bg-rose-50/50'
                          : 'text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${likedByMe ? 'fill-rose-600' : ''}`} />
                      {likedByMe ? 'Đã thích' : 'Thích'}
                    </button>
                    <a
                      href={`#profile-cmt-${post.id}`}
                      className="flex min-h-[40px] items-center justify-center gap-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Bình luận
                    </a>
                  </div>

                  {/* Comments */}
                  <div className="bg-gray-50/70 p-3.5 space-y-2.5 text-xs">
                    {commentsList.map((cmt) => {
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
                            className={`shrink-0 rounded-full mt-0.5 ${cmtAvatar ? 'hover:scale-110 transition-transform cursor-pointer' : 'cursor-default'}`}
                          >
                            <AvatarBadge name={cmt.authorName} src={cmtAvatar} size="md" />
                          </button>
                          <div className="flex-1 rounded-2xl bg-white border border-gray-200/80 px-3.5 py-2">
                            <div className="flex items-center justify-between gap-2">
                              {cmt.authorCode && cmt.authorCode !== 'GUEST' ? (
                                <Link
                                  href={`/unit-card?code=${encodeURIComponent(cmt.authorCode)}`}
                                  className="font-bold text-[#0056A3] hover:underline"
                                >
                                  {cmt.authorName}
                                </Link>
                              ) : (
                                <span className="font-bold text-gray-900">{cmt.authorName}</span>
                              )}
                              <span className="text-[10px] text-gray-400">
                                {new Date(cmt.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                            <p className="text-gray-700 mt-0.5">{cmt.content}</p>
                          </div>
                        </div>
                      );
                    })}

                    {canInteract && (
                      <div className="flex flex-wrap items-center gap-1">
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
                            className="h-6 w-6 rounded-full border border-gray-200 bg-white text-xs hover:scale-110 hover:border-sky-300 hover:bg-sky-50 transition-transform"
                            title={`Chèn ${emo}`}
                          >
                            {emo}
                          </button>
                        ))}
                      </div>
                    )}
                    <form
                      onSubmit={(e) => handleComment(e, post.id)}
                      className="flex items-center gap-2"
                    >
                      <input
                        id={`profile-cmt-${post.id}`}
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
                            ? 'Viết bình luận động viên Chi đoàn...'
                            : 'Đăng nhập để bình luận'
                        }
                        className="min-h-[36px] flex-1 rounded-full border border-gray-200 bg-white px-3.5 text-xs outline-none focus:border-[#0056A3] disabled:bg-gray-100"
                      />
                      <button
                        type="submit"
                        disabled={!canInteract || !(commentDrafts[post.id] || '').trim()}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0056A3] text-white hover:bg-[#004480] disabled:opacity-40"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </article>
              );
            })
          )}
        </div>
      ) : (
        /* Verified Activities & Proof History Tab */
        <div className="space-y-3">
          {unitActivities.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-7 text-center text-xs text-gray-500">
              Chưa có hoạt động minh chứng hoặc ảnh lưu trữ riêng cho đơn vị {unitCode}.
            </div>
          ) : (
            unitActivities.map((act) => (
              <div
                key={act.id}
                className="rounded-2xl border border-gray-200 bg-white p-4 shadow-2xs space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-gray-900 text-sm leading-snug">{act.title}</p>
                  <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {act.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
                  {act.date && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-[#0056A3]" />
                      {act.date.slice(0, 10)}
                    </span>
                  )}
                  {act.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-rose-500" />
                      {act.location}
                    </span>
                  )}
                  {act.attendees > 0 && <span>Quân số: {act.attendees} ĐVTN</span>}
                </div>
                {act.note && <p className="text-gray-700 leading-relaxed">{act.note}</p>}
                {act.image && (
                  <button
                    type="button"
                    onClick={() => setLightboxImage({ src: act.image!, title: act.title })}
                    className="block w-full overflow-hidden rounded-xl border border-gray-200"
                  >
                    <img
                      src={act.image}
                      alt={act.title}
                      className="max-h-56 w-full object-cover"
                    />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div className="max-w-3xl w-full space-y-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-white">
              <p className="text-sm font-bold truncate">{lightboxImage.title}</p>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={lightboxImage.src}
              alt={lightboxImage.title}
              className="w-full max-h-[80vh] object-contain rounded-xl bg-black"
            />
          </div>
        </div>
      )}
    </div>
  );
}
