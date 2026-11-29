import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, MessageSquare, Plus, Send, ThumbsUp } from 'lucide-react';
import type { ForumPost, ForumReply, HarvestRecord } from '../types/kompos';

interface CommunityModuleProps {
  posts: ForumPost[];
  harvests: HarvestRecord[];
  onAddPost: (post: ForumPost) => void;
  onAddReply: (postId: string, reply: ForumReply) => void;
  onOpenHarvestModal: () => void;
}

export const CommunityModule: React.FC<CommunityModuleProps> = ({
  posts,
  harvests,
  onAddPost,
  onAddReply,
  onOpenHarvestModal,
}) => {
  const [activeTab, setActiveTab] = useState<'forum' | 'gallery'>('forum');
  const [topicFilter, setTopicFilter] = useState<string>('Semua');

  const [author, setAuthor] = useState('');
  const [location, setLocation] = useState('');
  const [topic, setTopic] = useState<ForumPost['topic']>('Pemula');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const filteredPosts = useMemo(() => {
    if (topicFilter === 'Semua') return posts;
    return posts.filter((p) => p.topic === topicFilter);
  }, [posts, topicFilter]);

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onAddPost({
      id: `post-${Date.now()}`,
      author: author.trim() || 'Petani KOMPOS',
      location: location.trim() || 'Anggota Koperasi',
      topic,
      title: title.trim(),
      body: body.trim(),
      likes: 1,
      createdAt: new Date().toISOString(),
      replies: [],
    });
    setTitle('');
    setBody('');
  };

  const handleReplySubmit = (postId: string) => {
    const content = replyDrafts[postId]?.trim();
    if (!content) return;
    onAddReply(postId, {
      id: `rep-${Date.now()}`,
      author: author.trim() || 'Anggota KOMPOS',
      role: 'Anggota Komunitas',
      content,
      createdAt: new Date().toISOString(),
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('forum')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'forum'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Forum Diskusi & Tanya Jawab
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'gallery'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Galeri Hasil Panen Komunitas
          </button>
        </div>

        {activeTab === 'gallery' && (
          <button
            type="button"
            onClick={onOpenHarvestModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer w-fit"
          >
            <Plus className="w-4 h-4" />
            <span>Pamerkan Hasil Panen</span>
          </button>
        )}
      </div>

      {activeTab === 'forum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* New Topic Form */}
          <form
            onSubmit={handleCreatePost}
            className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 h-fit"
          >
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Buat Pertanyaan atau Bagikan Tips
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Nama Anda"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
              <input
                type="text"
                placeholder="Kota / Blok"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value as ForumPost['topic'])}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            >
              <option value="Pemula">Pemula & Kebun Rumah</option>
              <option value="Hama & Penyakit">Tanya Jawab Hama & Penyakit</option>
              <option value="Irigasi & IoT">Irigasi Tetes & Sensor IoT</option>
              <option value="Kompos Organik">Kompos & Ekonomi Sirkular</option>
            </select>

            <input
              type="text"
              placeholder="Judul diskusi atau masalah tanaman..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />

            <textarea
              rows={4}
              placeholder="Jelaskan pengalaman, gejala daun, atau tips bercocok tanam Anda..."
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Terbitkan ke Forum</span>
            </button>
          </form>

          {/* Posts Feed */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit">
              {['Semua', 'Pemula', 'Hama & Penyakit', 'Irigasi & IoT', 'Kompos Organik'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTopicFilter(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                    topicFilter === t
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {filteredPosts.map((post) => {
              const isLiked = !!likedIds[post.id];
              return (
                <article
                  key={post.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {post.topic} · {post.author} ({post.location}) ·{' '}
                      <span className="font-mono">{post.createdAt.slice(0, 10)}</span>
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {post.title}
                    </h3>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {post.body}
                  </p>

                  <div className="flex items-center gap-4 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setLikedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className={`inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                        isLiked
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span className="font-mono">{post.likes + (isLiked ? 1 : 0)}</span>
                      <span>Membantu</span>
                    </button>
                    <span className="text-slate-500 dark:text-slate-400">
                      {post.replies.length} balasan
                    </span>
                  </div>

                  {post.replies.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      {post.replies.map((rep) => (
                        <div
                          key={rep.id}
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-sm space-y-1"
                        >
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {rep.author}{' '}
                            <span className="font-normal text-slate-500 dark:text-slate-400">
                              · {rep.role}
                            </span>
                          </p>
                          <p className="text-slate-600 dark:text-slate-300">{rep.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      placeholder="Tulis balasan atau saran Anda..."
                      value={replyDrafts[post.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplySubmit(post.id)}
                      className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 cursor-pointer"
                    >
                      Balas
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'gallery' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {harvests.map((item) => (
            <article
              key={item.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={`${item.commodity} oleh ${item.farmerName}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <ImageIcon className="w-8 h-8" />
                      <span className="text-xs">{item.commodity}</span>
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono">{item.date}</span> · {item.grade} · {item.farmerName}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {item.commodity}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {item.aiNotes || `Dipanen dari ${item.plotName}`}
                  </p>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {item.weightKg.toFixed(1)} kg
                </span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400">
                  Rp {item.revenueIdr.toLocaleString('id-ID')}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
