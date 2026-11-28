// Danh mục chương và chủ đề (bám theo 16 file script của môn Quản trị thương hiệu)
window.CHAPTERS = [
  { id: 1, title: "Tổng quan về quản trị thương hiệu", short: "Tổng quan", topics: [
    { id: "1.1", title: "Khái niệm, vai trò, chức năng của thương hiệu và môi trường tác động" },
    { id: "1.2", title: "Tài sản thương hiệu và quy trình quản trị thương hiệu chiến lược" } ] },
  { id: 2, title: "Các mô hình xây dựng thương hiệu", short: "Mô hình", topics: [
    { id: "2.1", title: "Mô hình định vị thương hiệu" },
    { id: "2.2", title: "Mô hình cộng hưởng thương hiệu" } ] },
  { id: 3, title: "Hệ thống nhận diện thương hiệu", short: "Nhận diện", topics: [
    { id: "3.1", title: "Khái niệm hệ thống nhận diện và tiêu chí lựa chọn yếu tố" },
    { id: "3.2", title: "Các yếu tố nhận diện và nguyên tắc xây dựng" } ] },
  { id: 4, title: "Kiến trúc thương hiệu", short: "Kiến trúc", topics: [
    { id: "4.1", title: "Định nghĩa, vai trò và cấp độ thương hiệu" },
    { id: "4.2", title: "Mô hình thương hiệu chung và ngôi nhà thương hiệu" },
    { id: "4.3", title: "Mô hình tổ chim và thương hiệu được bảo trợ" } ] },
  { id: 5, title: "Danh mục thương hiệu", short: "Danh mục", topics: [
    { id: "5.1", title: "Định nghĩa và vai trò của danh mục thương hiệu" },
    { id: "5.2", title: "Mở rộng thương hiệu và ưu nhược điểm" } ] },
  { id: 6, title: "Marketing thương hiệu", short: "Marketing", topics: [
    { id: "6.1", title: "Marketing thương hiệu, quảng cáo và khuyến mãi" },
    { id: "6.2", title: "PR, marketing trực tiếp, bán hàng cá nhân và đánh giá IMC" } ] },
  { id: 7, title: "Hệ thống đo lường tài sản thương hiệu", short: "Đo lường", topics: [
    { id: "7.1", title: "Hệ thống đo lường: kiểm toán và nghiên cứu theo dõi" },
    { id: "7.2", title: "Phương pháp và thang đo tài sản thương hiệu" } ] },
  { id: 8, title: "Quản trị tài sản thương hiệu", short: "Quản trị TSTH", topics: [
    { id: "8.1", title: "Quản trị tài sản thương hiệu theo thời gian" },
    { id: "8.2", title: "Quản trị tài sản thương hiệu theo không gian" } ] }
];
window.QB = [];
// q(chủ đề, câu hỏi, [đáp án ĐÚNG, sai, sai, sai], giải thích, kiến thức mở rộng?)
window.q = function (t, text, o, e, x) { window.QB.push({ t, q: text, o, e, x: x || "" }); };
