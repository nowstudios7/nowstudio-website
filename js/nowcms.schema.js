/* ─────────────────────────────────────────────────────────────
   NOW·STUDIO — CMS: khai báo nội dung (content model)
   Đây là file DUY NHẤT bạn/mình sửa khi muốn thêm ô nội dung
   mới hoặc thêm section mới. Không có logic, chỉ khai báo.

   Mỗi field gồm:
     key     — đường dẫn trong dữ liệu (fields.<key>)
     target  — ổ cắm trong HTML: data-cms="<target>"
     type    — loại ô: text | lines | paragraphs | link | imageList | statList
     label   — tên hiển thị trong trang quản lý
     hint    — câu hướng dẫn dưới ô
     group   — nhóm để xếp form trong admin
   Thêm section mới = thêm một entry vào `sections`, không sửa
   nowcms.js, không sửa admin.
   ───────────────────────────────────────────────────────────── */
window.NOWCMS_SCHEMA = {

  /* Nguồn dữ liệu đang dùng: 'json' (file trong web) hoặc 'sanity' (CMS online).
     Bước 2 chỉ cần đổi dòng này sang 'sanity' và điền config bên dưới. */
  source: 'json',

  sanity: {
    projectId: '',        // điền ở Bước 2
    dataset: 'production',
    apiVersion: '2024-10-01',
    useCdn: true
  },

  focusOptions: [
    { value: 'center 26%', label: 'Mặt phía trên (mặc định)' },
    { value: 'center 40%', label: 'Hơi trên' },
    { value: 'center', label: 'Giữa ảnh' },
    { value: 'center top', label: 'Sát trên' },
    { value: 'center bottom', label: 'Sát dưới' }
  ],

  sections: {

    hero: {
      title: 'Hero',
      icon: '▣',
      source: 'content/hero.json',
      sanityType: 'section.hero',
      groups: [
        { id: 'media', title: 'Ảnh Hero — slideshow' },
        { id: 'caption', title: 'Caption trên ảnh' },
        { id: 'copy', title: 'Chữ' },
        { id: 'cta', title: 'Nút bấm' },
        { id: 'facts', title: 'Số liệu & dòng cuối' }
      ],
      fields: [
        {
          key: 'slides', target: 'hero.slides', type: 'imageList', group: 'media',
          label: 'Ảnh slideshow', min: 1,
          hint: 'Ảnh đầu tiên hiện trước. Số dots tự đổi theo số ảnh. “Điểm nhìn” quyết định phần nào của ảnh được giữ khi crop trên điện thoại.',
          onRender: 'initHeroSlider'
        },
        { key: 'caption.name', target: 'hero.caption.name', type: 'text', group: 'caption', label: 'Tên cặp đôi' },
        { key: 'caption.meta', target: 'hero.caption.meta', type: 'text', group: 'caption', label: 'Địa điểm, năm' },

        { key: 'rail', target: 'hero.rail', type: 'text', group: 'copy', label: 'Dòng dọc cạnh trái' },
        { key: 'eyebrow', target: 'hero.eyebrow', type: 'text', group: 'copy', label: 'Dòng nhỏ trên tiêu đề' },
        {
          key: 'headline', target: 'hero.headline', type: 'lines', group: 'copy',
          label: 'Tiêu đề — mỗi dòng một hàng', rows: 3,
          hint: 'Đặt *dấu sao* quanh chữ muốn in nghiêng màu gold. Giữ 3 dòng ngắn để không vỡ trên điện thoại.'
        },
        { key: 'subheadline', target: 'hero.subheadline', type: 'text', group: 'copy', label: 'Dòng phụ (in nghiêng)' },
        {
          key: 'body', target: 'hero.body', type: 'paragraphs', group: 'copy',
          label: 'Mô tả', rows: 8, hint: 'Cách nhau một dòng trống = đoạn mới.'
        },
        { key: 'note', target: 'hero.note', type: 'text', group: 'copy', label: 'Ghi chú nhỏ (dịch vụ trọn gói)', rows: 3, multiline: true },

        { key: 'cta.primary', target: 'hero.cta.primary', type: 'link', group: 'cta', label: 'Nút chính' },
        { key: 'cta.secondary', target: 'hero.cta.secondary', type: 'link', group: 'cta', label: 'Nút phụ' },

        {
          key: 'stats', target: 'hero.stats', type: 'statList', group: 'facts',
          label: 'Số liệu', keepChild: '.hero-est',
          hint: 'Thêm hoặc bớt tự do — dải hairline tự chia đều.'
        },
        { key: 'badge', target: 'hero.badge', type: 'text', group: 'facts', label: 'Dòng bên phải dải số liệu' }
      ]
    },

    /* Gallery dùng renderer riêng (sections/gallery.js) vì layout được
       art-direct từng vị trí; loader chung bỏ qua nhờ external: true.
       Trang quản lý: admin/gallery.html */
    gallery: {
      title: 'Gallery',
      icon: '▤',
      external: true,
      admin: 'gallery.html',
      source: 'content/gallery.json',
      sanityType: 'section.gallery',
      groups: [],
      fields: []
    },

    /* Wedding Guide — module đầy đủ: bài viết, danh mục, tags, thư viện ảnh.
       Có trang quản lý riêng vì là collection nhiều bản ghi, không phải một
       section cố định — vẫn cùng vỏ dữ liệu và cùng luồng publish. */
    guide: {
      title: 'Wedding Guide',
      icon: '◧',
      external: true,
      admin: 'guide.html',
      source: 'content/guide.json',
      sanityType: 'collection.guide',
      groups: [],
      fields: []
    },

    /* Dịch vụ — renderer riêng (sections/services.js): danh sách dịch vụ
       có thứ tự, ẩn/hiện, hiển thị theo thiết bị. Trang quản lý: admin/services.html */
    services: {
      title: 'Dịch vụ',
      icon: '◇',
      external: true,
      admin: 'services.html',
      source: 'content/services.json',
      sanityType: 'section.services',
      groups: [],
      fields: []
    },

    /* Feedback khách hàng — ảnh chụp tin nhắn/bình luận gốc, hiện trong section #feedback trang chủ
       (sections/proofs.js). Trang quản lý: admin/proofs.html */
    proofs: {
      title: 'Feedback khách hàng',
      icon: '▦',
      external: true,
      admin: 'proofs.html',
      source: 'content/feedback-proofs.json',
      sanityType: 'collection.feedbackProofs',
      groups: [],
      fields: []
    },

    /* Mạng xã hội trong section Đặt Lịch Chụp — renderer riêng (sections/social.js).
       Trang quản lý: admin/social.html */
    social: {
      title: 'Mạng xã hội',
      icon: '◎',
      external: true,
      admin: 'social.html',
      source: 'content/social.json',
      sanityType: 'section.social',
      groups: [],
      fields: []
    },

    /* Giao diện: tông màu của TOÀN BỘ website (trang chủ + trang con).
       Áp dụng bằng js/now-theme.js, màu khai báo ở sections/now-theme.css.
       Trang quản lý: admin/theme.html */
    theme: {
      title: 'Giao diện & màu',
      icon: '◐',
      external: true,
      admin: 'theme.html',
      source: 'content/theme.json',
      sanityType: 'site.theme',
      groups: [],
      fields: []
    },

    /* Các phần dựng riêng của trang chủ mới: "Từng chi tiết" (5 chương ảnh chồng ảnh) và ảnh Lời mời cuối trang.
       Sửa bằng chế độ sửa trực tiếp (/sua): bấm chữ để gõ, thả ảnh vào ảnh để thay. */
    page: {
      title: 'Trang chủ: Từng chi tiết & Lời mời',
      icon: '◫',
      source: 'content/page.json',
      sanityType: 'section.page',
      groups: [{ id: 'atelier', title: 'Từng chi tiết' }, { id: 'closing', title: 'Lời mời cuối trang' }],
      fields: [0, 1, 2, 3, 4].reduce(function (all, i) {
        var n = 'Chương ' + (i + 1) + ' · ';
        return all.concat([
          { key: 'atelier.' + i + '.name', target: 'page.atelier.' + i + '.name', type: 'text', group: 'atelier', label: n + 'tên' },
          { key: 'atelier.' + i + '.desc', target: 'page.atelier.' + i + '.desc', type: 'text', group: 'atelier', label: n + 'mô tả' },
          { key: 'atelier.' + i + '.tag', target: 'page.atelier.' + i + '.tag', type: 'text', group: 'atelier', label: n + 'nhãn góc' },
          { key: 'atelier.' + i + '.bg', target: 'page.atelier.' + i + '.bg', type: 'image', group: 'atelier', label: n + 'ảnh nền (chỉ cảnh, không người)' },
          { key: 'atelier.' + i + '.card', target: 'page.atelier.' + i + '.card', type: 'image', group: 'atelier', label: n + 'ảnh giữa' }
        ]);
      }, []).concat([
        { key: 'closing.image', target: 'page.closing.image', type: 'image', group: 'closing', label: 'Ảnh nền Lời mời' }
      ])
    }

    /* Section tiếp theo làm y hệt — ví dụ:
    portfolio: {
      title: 'Bộ sưu tập', source: 'content/portfolio.json',
      sanityType: 'section.portfolio',
      groups: [{ id:'copy', title:'Chữ' }, { id:'media', title:'Ảnh' }],
      fields: [
        { key:'title',  target:'portfolio.title',  type:'text',      group:'copy' },
        { key:'items',  target:'portfolio.items',  type:'imageList', group:'media' }
      ]
    }
    */
  }
};
