// Complete "Dự Án Sương Lặng" Story Lore for Silent Mist (5 Chapters, 50 Levels, 100% Vietnamese)
import { getLevelConfig } from '../engine/constants.js';

// =========================================================================
// CHAPTER 1 (Màn 1–10): DƯ ÂM LỚP HỌC — TRƯỜNG HỌC BỎ HOANG
// =========================================================================
const CHAPTER_1_NOTES = {
  1: [
    {
      id: 'ch1-l1-n1',
      code: 'HỒ SƠ #01',
      chapter: 1,
      title: 'Thẻ Nhớ Máy Quay Của Huy (01:48)',
      author: 'Ghi chép tự động — Máy quay cầm tay của Huy',
      body:
        '“Tụi mày nghe rõ không? Tao đã lẻn vào Trường THPT Sương Mù để quay tư liệu vụ đóng cửa bí ẩn năm 1994. ' +
        'Đáng lẽ đây chỉ là một ngôi trường bỏ hoang... nhưng dưới sân trường có tiếng ai đó cứ gọi tên từng đứa lớp 12A3.”\n\n' +
        '“Cổng sắt phía sau vừa tự sập lại. Pin máy quay chỉ còn 4%... Nếu Minh, Linh, Khoa hay An tìm thấy mảnh giấy này, nhớ giữ đèn pin luôn hướng về phía trước.”',
    },
    {
      id: 'ch1-l1-n2',
      code: 'HỒ SƠ #02',
      chapter: 1,
      title: 'Bản Tin Cũ Năm 1994 (Bị Xé Nửa)',
      author: 'Báo Địa Phương — Tháng 11/1994',
      body:
        '“Sau ba đêm liên tiếp sương mù dày đặc bất thường tràn lên từ khu vực sân thể chất, 14 học sinh nội trú báo cáo nghe thấy giọng nói quen thuộc vang lên từ dưới lòng đất.\n' +
        'Sáng ngày 14/11/1994, nhà trường bất ngờ bị niêm phong vô thời hạn với lý do ‘sụt lún nền móng’. Mọi hồ sơ kiểm định địa chất đều bị niêm phong cấp mật.”',
    },
  ],
  2: [
    {
      id: 'ch1-l2-n1',
      code: 'HỒ SƠ #03',
      chapter: 1,
      title: 'Sổ Trực Đêm Bảo Vệ Trường',
      author: 'Ông Tư — Bảo vệ trực cổng (1994)',
      body:
        '“Đêm nào cũng vậy, đúng 2 giờ 14 phút, mấy cái tủ sắt hành lang lại rung nhẹ. Có một cái bóng cao gần 3 mét đứng lặng ở cuối dãy phòng học, mặt phẳng lì chỉ có hai đốm sáng trắng mờ.\n' +
        'Nó cực sợ ánh đèn pin chiếu thẳng vào mặt — chỉ cần soi thẳng 0,8 giây là nó giơ tay che mặt rồi lùi biến vào góc tối. Nhưng đừng bao giờ để nó áp sát sau lưng!”',
    },
  ],
  3: [
    {
      id: 'ch1-l3-n1',
      code: 'HỒ SƠ #04',
      chapter: 1,
      title: 'Biên Bản Phòng Giám Thị',
      author: 'Thầy Hiệu Phó — Tháng 10/1994',
      body:
        '“Học sinh khối 11 liên tục mất tập trung vì tiếng ù trầm vọng lên từ sàn lớp học tầng trệt. Khi kiểm tra bản vẽ cũ, tôi phát hiện bên dưới nền trường có một đường hầm bê tông nối thẳng sang khu cơ sở y tế bỏ hoang.\n' +
        'Ai đó đã vẽ các ký hiệu huỳnh quang ẩn lên tường hành lang — chỉ khi rọi đèn pin trực tiếp mới thấy thứ tự gạt công tắc mở khóa kho.”',
    },
  ],
  4: [
    {
      id: 'ch1-l4-n1',
      code: 'HỒ SƠ #05',
      chapter: 1,
      title: 'Mảnh Nhật Ký Của Huy (Trang Rách)',
      author: 'Huy',
      body:
        '“Tao làm rơi chân máy quay ở dãy phòng thí nghiệm rồi. Cái thứ cao lêu nghêu đó không chỉ đi tuần — nó lắng nghe tiếng chạy và tiếng cửa mở.\n' +
        'Nếu tụi mày đang đi tìm tao: đừng tách lẻ quá xa! Khi đồng đội gục ngã, hãy rọi đèn đuổi nó đi rồi giữ [E] 2 giây để kéo bạn dậy.”',
    },
  ],
  5: [
    {
      id: 'ch1-l5-n1',
      code: 'HỒ SƠ #06',
      chapter: 1,
      title: 'Hóa Đơn Vận Chuyển Thiết Bị Lạ',
      author: 'Kho Thiết Bị Trường Học — 1993',
      body:
        '“Người nhận: Tổ Nghiên Cứu Sóng Âm — Hầm B1 (mã hồ sơ: DỰ ÁN SƯƠNG LẶNG).\n' +
        'Hàng hóa: 12 máy phát tần số hạ âm, 40 cuộn cáp chì chống nhiễu. Ghi chú: Tuyệt đối không để giáo viên và học sinh biết lối thông xuống hầm nằm sau cửa phòng điện tầng trệt.”',
    },
  ],
  6: [
    {
      id: 'ch1-l6-n1',
      code: 'HỒ SƠ #07',
      chapter: 1,
      title: 'Bức Thư Chưa Kịp Gửi Của Nữ Sinh',
      author: 'Lan Anh — Lớp 12A3 (1994)',
      body:
        '“Gửi mẹ, tối qua con lại nghe tiếng mẹ gọi ngay ngoài cửa sổ lớp học tầng 2, rõ mồn một từng chữ. Nhưng nhà mình cách trường hơn 20 cây số mà...\n' +
        'Sương hôm nay lạnh buốt và có mùi đất ướt. Thầy hiệu trưởng vừa khóa hết cầu thang thoát hiểm.”',
    },
  ],
  7: [
    {
      id: 'ch1-l7-n1',
      code: 'HỒ SƠ #08',
      chapter: 1,
      title: 'Ghi Chép Trên Vỏ Băng MiniDV Của Huy',
      author: 'Huy',
      body:
        '“Tao đã quay được cảnh nắp hầm sắt dưới cuối dãy phòng học tự hé mở! Sương mù không phải từ ngoài trời bay vào — nó đang trào NGƯỢC từ bên dưới tầng hầm lên!\n' +
        'Tao phải chui xuống đó trước khi Bóng Đen khóa kín tầng này. Minh, Linh, Khoa, An... nếu tụi mày đọc được dòng này, hãy đi theo dấu dây máy quay!”',
    },
  ],
  8: [
    {
      id: 'ch1-l8-n1',
      code: 'HỒ SƠ #09',
      chapter: 1,
      title: 'Lệnh Di Tản Khẩn Cấp (Mật)',
      author: 'Ban Chỉ Huy Dự Án — 14/11/1994',
      body:
        '“MẪU THỬ SÓNG ÂM ĐÃ VỠ NGƯỠNG CỘNG HƯỞNG. Toàn bộ học sinh phải được sơ tán trước rạng sáng với lý do sụt lún.\n' +
        'Hàn kín cầu thang xuống Tầng Hầm Bệnh Viện. Kẻ nào còn kẹt ở tầng hầm coi như mất tích.”',
    },
  ],
  9: [
    {
      id: 'ch1-l9-n1',
      code: 'HỒ SƠ #10',
      chapter: 1,
      title: 'Mảnh Băng Đeo Tay Dính Bụi Của Huy',
      author: 'Tìm thấy gần cửa hầm tầng trệt',
      body:
        '“Cửa hầm xuống khu bệnh viện ngầm ngay phía sau khu nhà hiệu bộ! Nhưng hệ thống điện cả trường sắp sập hoàn toàn rồi.\n' +
        'Tao nghe thấy tiếng còi báo động rất nhỏ vọng lên từ dưới sâu. Chuẩn bị tinh thần đi, tầng tiếp theo không còn là trường học nữa...”',
    },
  ],
  10: [
    {
      id: 'ch1-l10-n1',
      code: 'HỒ SƠ #11 — MÀN 10',
      chapter: 1,
      title: 'Cầu Dao Tổng Đã Nổ — Lối Xuống Hầm',
      author: 'Huy (Viết vội bằng bút dạ đỏ)',
      body:
        '“TOÀN KHU MẤT ĐIỆN RỒI! Bóng Đen Hành Lang đang điên cuồng săn lùng trong bóng tối!\n' +
        'Giải nhanh toàn bộ khóa an ninh, mở Cửa Hầm xuống tầng dưới trước khi cả nhóm bị vây kín. Tao để lại dấu đèn nháy dẫn đường xuống Chương 2!”',
    },
  ],
};

// =========================================================================
// CHAPTER 2 (Màn 11–20): DỰ ÁN SƯƠNG LẶNG — TẦNG HẦM BỆNH VIỆN CŨ
// =========================================================================
const CHAPTER_2_NOTES = {
  11: [
    {
      id: 'ch2-l11-n1',
      code: 'HỒ SƠ #12',
      chapter: 2,
      title: 'Hồ Sơ Mật: Dự Án Sương Lặng (1994)',
      author: 'TS. Nguyễn Hoàng — Trưởng Dự Án',
      body:
        '“Mục tiêu của DỰ ÁN SƯƠNG LẶNG là dùng sóng hạ âm đặc biệt để triệt tiêu ký ức sang chấn ở bệnh nhân tâm thần tại khu điều trị ngầm dưới trường học.\n' +
        'Nhưng tần số 14,7 Hz lại đánh thức một hiện tượng ngưng tụ sương bất thường từ tầng đá ngầm. Ánh đèn bệnh viện chuyển sắc xanh úa, và các bệnh nhân bắt đầu nghe thấy những giọng nói không thuộc về con người.”',
    },
    {
      id: 'ch2-l11-n2',
      code: 'HỒ SƠ #13',
      chapter: 2,
      title: 'Cảnh Báo Y Tế: Kẻ Mù Băng Gạc',
      author: 'Y Tá Trực Ca Hầm B2',
      body:
        '“Bệnh nhân số 09 — kẻ bị quấn kín băng gạc quanh đầu sau sự cố nổ loa sóng âm — ĐÃ MẤT HOÀN TOÀN THỊ LỰC. Đèn pin hoàn toàn vô tác dụng với nó!\n' +
        'Đổi lại, thính giác của nó nhạy gấp mười lần người thường: tiếng chạy Shift, tiếng van hơi nước xì hay tiếng đóng mở cửa mạnh đều kéo nó lao tới ngay lập tức. HÃY ĐI BỘ NHẸ HOẶC ĐỨNG IM TẮT ĐÈN!”',
    },
  ],
  12: [
    {
      id: 'ch2-l12-n1',
      code: 'HỒ SƠ #14',
      chapter: 2,
      title: 'Ghi Chú Sửa Ống Hơi Nước',
      author: 'Kỹ Thuật Viên Hầm B2',
      body:
        '“Áp suất nồi hơi tăng quá ngưỡng sau khi khu bệnh viện bị bỏ hoang. Muốn mở khóa thang máy lên mặt đất phải khóa hết các van hơi đỏ rải rác quanh khu nồi hơi.\n' +
        'Cảnh báo: Mỗi lần vặn khóa van, ống sẽ rít lên cực to — khóa xong hãy lặng lẽ rút khỏi phòng ngay trước khi Kẻ Mù Băng Gạc tìm đến!”',
    },
  ],
  13: [
    {
      id: 'ch2-l13-n1',
      code: 'HỒ SƠ #15',
      chapter: 2,
      title: 'Sơ Đồ Mạch Màu Phòng Phẫu Thuật',
      author: 'Kỹ sư điện bệnh viện',
      body:
        '“Bảng công tắc điện 4 màu hay bị chập khi ẩm. Tôi đã vẽ sẵn thứ tự bật màu bằng bút lông lên Bảng Trắng trong phòng bên cạnh.\n' +
        'Gạt sai một màu là cầu dao nổ tia lửa vang cả hành lang — đủ để đánh thức mọi thứ đang rình mò trong tầng hầm này.”',
    },
  ],
  14: [
    {
      id: 'ch2-l14-n1',
      code: 'HỒ SƠ #16',
      chapter: 2,
      title: 'Bản Ghi Âm Giọng Của Huy (Băng Cassette)',
      author: 'Tìm thấy trên xe đẩy y tế',
      body:
        '“Mình không bị ảo giác... Có kẻ nào đó vừa nhại lại chính giọng của mình qua loa thông báo bệnh viện!\n' +
        'Hồ sơ ở đây nói ‘Dự Án Sương Lặng’ đã bị đóng cửa khẩn cấp vì sương mù bắt đầu tự ghi nhớ và sao chép giọng nói của nạn nhân. Mình phải tìm thang máy thoát lên khu dân cư phía trên!”',
    },
  ],
  15: [
    {
      id: 'ch2-l15-n1',
      code: 'HỒ SƠ #17',
      chapter: 2,
      title: 'Báo Cáo Khám Nghiệm Sóng Âm #04',
      author: 'TS. Nguyễn Hoàng',
      body:
        '“Chúng tôi đã nhầm. Sóng hạ âm không tạo ra màn sương — nó chỉ mở một vết nứt dẫn vào MẠCH SƯƠNG CỔ nằm sâu bên dưới khu mỏ cũ cạnh thành phố.\n' +
        'Mọi bệnh nhân tiếp xúc trực tiếp với làn sương đậm đặc đều biến dạng thành vật dẫn cho thực thể phía sau nó.”',
    },
  ],
  16: [
    {
      id: 'ch2-l16-n1',
      code: 'HỒ SƠ #18',
      chapter: 2,
      title: 'Sổ Trực Phòng Cách Ly',
      author: 'Bác Sĩ Trực Đêm',
      body:
        '“02:14 sáng: Mất liên lạc với tổ kỹ thuật tại hầm nồi hơi. Kẻ Mù Băng Gạc đứng giữa hành lang ngoẹo đầu lắng nghe suốt 20 phút.\n' +
        'Nó đi qua ngay sát tủ sắt tôi đang trốn chỉ cách nửa bước chân. Nín thở, đừng cử động — nó sẽ bỏ đi.”',
    },
  ],
  17: [
    {
      id: 'ch2-l17-n1',
      code: 'HỒ SƠ #19',
      chapter: 2,
      title: 'Mảnh Áo Khoác Của Huy',
      author: 'Mắc trên tay nắm cửa Nhà Xác Hầm B2',
      body:
        '“Thang máy trục B dẫn thẳng lên sân sau khu Chung Cư Hoang bên kia đồi. Tao đã khởi động được một nửa nguồn điện nhưng Kẻ Mù chặn mất lối quay lại.\n' +
        'Đừng gây tiếng ồn gần nó! Hãy chia nhau tìm bảng trắng và khóa van hơi thật cẩn thận.”',
    },
  ],
  18: [
    {
      id: 'ch2-l18-n1',
      code: 'HỒ SƠ #20',
      chapter: 2,
      title: 'Biên Bản Phong Tỏa Tháng 12/1994',
      author: 'Ủy Ban An Ninh Dự Án',
      body:
        '“Đổ bê tông bịt toàn bộ lối thông giữa bệnh viện ngầm và hầm mỏ. Hệ thống báo động cháy/rò rỉ khí độc vẫn còn pin dự phòng — tuyệt đối không kích hoạt còi hú, vì âm thanh sẽ khiến các mẫu vật trong hầm nổi loạn.”',
    },
  ],
  19: [
    {
      id: 'ch2-l19-n1',
      code: 'HỒ SƠ #21',
      chapter: 2,
      title: 'Sơ Đồ Trục Thang Máy Lên Mặt Đất',
      author: 'Huy',
      body:
        '“Còn một tầng hầm cuối cùng trước khi tới Thang Máy Thoát Lên Mặt Đất! Nhưng hệ thống báo động rò rỉ vừa sáng đèn đỏ cảnh báo quá tải.\n' +
        'Một khi còi bệnh viện hú vang, Kẻ Mù Băng Gạc sẽ điên cuồng lao theo từng nhịp còi khắp hành lang!”',
    },
  ],
  20: [
    {
      id: 'ch2-l20-n1',
      code: 'HỒ SƠ #22 — MÀN 20',
      chapter: 2,
      title: 'BÁO ĐỘNG ĐỎ TOÀN TẦNG HẦM!',
      author: 'Hệ Thống Cảnh Báo Bệnh Viện 1994',
      body:
        '“CẢNH BÁO KHẨN CẤP: Còi báo động bệnh viện đang hú vang liên hồi! Kẻ Mù Băng Gạc bị kích động tột độ và đang săn lùng theo tiếng còi.\n' +
        'Nhanh chóng hoàn thành các cơ chế khóa cuối cùng để kích hoạt THANG MÁY THOÁT LÊN MẶT ĐẤT sang Chương 3!”',
    },
  ],
};

// =========================================================================
// CHAPTER 3 (Màn 21–30): CHUNG CƯ HOANG SƯƠNG MÙ — KẺ GIẢ DẠNG
// =========================================================================
const CHAPTER_3_NOTES = {
  21: [
    {
      id: 'ch3-l21-n1',
      code: 'HỒ SƠ #23',
      chapter: 3,
      title: 'Sổ Đăng Ký Chung Cư Cũ (Trang Cuối)',
      author: 'Quản Lý Khu Chung Cư',
      body:
        '“Kể từ khi làn sương từ bệnh viện cũ tràn qua con dốc, không gian bên trong khu chung cư này bắt đầu bị bẻ cong kỳ lạ. Hành lang tầng 2 bỗng dài vô tận, nhiều căn hộ mở cửa ra lại thông sang dãy phòng khác.\n' +
        'Toàn bộ cư dân đã rời đi chỉ sau một tuần... trừ những người lỡ mở cửa khi nghe tiếng người thân gọi ngoài hành lang lúc 2 giờ sáng.”',
    },
    {
      id: 'ch3-l21-n2',
      code: 'HỒ SƠ #24',
      chapter: 3,
      title: 'Cảnh Báo Tuyệt Mật: Kẻ Giả Dạng',
      author: 'Huy (Viết run rẩy sau cánh cửa Phòng 201)',
      body:
        '“ĐỪNG TIN TIẾNG GỌI NGOÀI HÀNH LANG! Có một thứ mang hình dáng giống hệt con người mặc đồ tối màu, tự mở cửa phòng, giả tiếng bước chân và nhại giọng tụi mình để dụ lại gần!\n' +
        'Cách nhận biết duy nhất: KẺ GIẢ DẠNG KHÔNG CẦM ĐÈN PIN, khuôn mặt tối đen, khớp tay vặn vẹo khi áp sát và TUYỆT ĐỐI KHÔNG BAO GIỜ HIỆN BIỂU TƯỢNG PING [G]!”',
    },
  ],
  22: [
    {
      id: 'ch3-l22-n1',
      code: 'HỒ SƠ #25',
      chapter: 3,
      title: 'Ghi Chép Cư Dân Phòng 204',
      author: 'Anh Hùng — Phòng 204',
      body:
        '“Đêm qua tôi nghe rõ giọng vợ tôi thì thầm ‘Qua bên này nhanh lên’ ngay ngoài hành lang, dù cô ấy đang ngủ ngay cạnh tôi trên giường.\n' +
        'Nhìn qua khe cửa, tôi thấy một bóng người đứng im không cầm đèn, hai cánh tay từ từ bẻ ngược góc khuỷu rồi vặn nắm đấm cửa...”',
    },
  ],
  23: [
    {
      id: 'ch3-l23-n1',
      code: 'HỒ SƠ #26',
      chapter: 3,
      title: 'Bản Đo Không Gian Bị Bẻ Cong',
      author: 'Ghi chép thất lạc của TS. Nguyễn Hoàng',
      body:
        '“Làn sương không chỉ là khí ẩm — nó hoạt động như một chiếc lồng không gian khép kín. Ai bước vào vùng sương đặc mà không phá vỡ đúng các điểm neo khóa điện sẽ mãi đi vòng tròn trong cùng một hành lang.”',
    },
  ],
  24: [
    {
      id: 'ch3-l24-n1',
      code: 'HỒ SƠ #27',
      chapter: 3,
      title: 'Tin Nhắn Ghi Giấy Của Huy',
      author: 'Huy',
      body:
        '“Tụi mày đã lên tới chung cư rồi đúng không? Điện thoại tao mất sóng hoàn toàn từ hồi ở trường — KHOAN ĐÃ, vậy tin nhắn lúc 02:14 sáng tụi mày nhận được... nếu tao chỉ gửi MỘT lần, tại sao máy tao lại hiện đã gửi lặp đi lặp lại?\n' +
        'Dùng phím [G] Ping vị trí để xác nhận đồng đội thật! Đừng bao giờ đi theo giọng nói không có Ping!”',
    },
  ],
  25: [
    {
      id: 'ch3-l25-n1',
      code: 'HỒ SƠ #28',
      chapter: 3,
      title: 'Sổ Giặt Là Tầng 3',
      author: 'Nhân viên tòa nhà',
      body:
        '“Cửa gỗ các phòng ngủ tầng 3 đêm nào cũng tự bật mở từng cái một từ đầu đến cuối hành lang. Sáng ra kiểm tra thấy vết bùn đen của hầm mỏ in dài xuống lối cầu thang hầm thoát nước phía sau.”',
    },
  ],
  26: [
    {
      id: 'ch3-l26-n1',
      code: 'HỒ SƠ #29',
      chapter: 3,
      title: 'Mảnh Giấy Trong Phòng Quản Lý',
      author: 'Khách trọ Phòng 302',
      body:
        '“Mỗi khi đèn hành lang bắt đầu chớp tắt dồn dập, có nghĩa là nó đã ngừng giả vờ và sắp lao tới với tốc độ kinh hoàng. Hãy đóng cửa gỗ lại cản đường hoặc chui vào tủ sắt ngay lập tức.”',
    },
  ],
  27: [
    {
      id: 'ch3-l27-n1',
      code: 'HỒ SƠ #30',
      chapter: 3,
      title: 'Bản Đồ Lối Thoát Xuống Cống Ngầm',
      author: 'Huy',
      body:
        '“Cổng chính khu chung cư bị tường sương đặc chặn cứng không thể bước qua. Lối duy nhất xuyên qua vùng bẻ cong không gian là cửa hầm kỹ thuật dẫn xuống Hầm Mỏ & Cống Ngầm cổ bên dưới nền đồi!”',
    },
  ],
  28: [
    {
      id: 'ch3-l28-n1',
      code: 'HỒ SƠ #31',
      chapter: 3,
      title: 'Nhật Ký Đêm Cuối Tại Chung Cư',
      author: 'Không rõ tác giả',
      body:
        '“Nó học giọng nói của chúng ta ngày càng giống. Lúc nãy tôi còn nghe nó bắt chước cả tiếng cười của Huy. Đừng trả lời bất cứ ai đứng trong góc tối không cầm đèn pin.”',
    },
  ],
  29: [
    {
      id: 'ch3-l29-n1',
      code: 'HỒ SƠ #32',
      chapter: 3,
      title: 'Dấu Mũi Tên Của Huy',
      author: 'Vẽ trên cửa gỗ hành lang cuối',
      body:
        '“Chỉ còn một tầng nữa là tới Lối Hầm Ngầm Sang Chương 4! Nhưng điện áp toàn dãy hành lang đang sụt mạnh — đèn phía sau lưng đang nổ từng bóng một!”',
    },
  ],
  30: [
    {
      id: 'ch3-l30-n1',
      code: 'HỒ SƠ #33 — MÀN 30',
      chapter: 3,
      title: 'CHẠY NGAY — ĐÈN ĐANG TẮT DẦN SAU LƯNG!',
      author: 'Cảnh Báo Sinh Tồn',
      body:
        '“Kẻ Giả Dạng đã lộ nguyên hình và lao đuổi ở tốc độ tối đa! Từng bóng đèn hành lang đang chớp nổ và tắt ngấm ngay sau bước chân của cả nhóm!\n' +
        'Đừng ngoái đầu lại — giải nhanh cơ chế khóa và lao xuống LỐI HẦM NGẦM SANG CHƯƠNG 4!”',
    },
  ],
};

// =========================================================================
// CHAPTER 4 (Màn 31–40): HẦM MỎ & CỐNG NGẦM — MẠCH SƯƠNG CỔ
// =========================================================================
const CHAPTER_4_NOTES = {
  31: [
    {
      id: 'ch4-l31-n1',
      code: 'HỒ SƠ #34',
      chapter: 4,
      title: 'Nhật Ký Công Nhân Hầm Mỏ (1987)',
      author: 'Tổ Trưởng Khai Thác — Ông Lâm',
      body:
        '“Ngày 03/08/1987: Khi mũi khoan chạm tới độ sâu 80 mét dưới chân đồi rừng cổ, vách đá nứt toác và phun ra một luồng khí lạnh trắng đục không mùi — anh em gọi nó là ‘MẠCH SƯƠNG CỔ’.\n' +
        'Kể từ hôm đó, nước nhỏ giọt trong đường hầm cứ vọng thành tiếng thì thầm, và 7 năm sau mấy ông khoa học của Dự Án Sương Lặng kéo tới xây bệnh viện ngầm ngay phía trên mạch đá này.”',
    },
    {
      id: 'ch4-l31-n2',
      code: 'HỒ SƠ #35',
      chapter: 4,
      title: 'Cảnh Báo: Bóng Đêm Hầm Mỏ',
      author: 'Công nhân sống sót duy nhất (1987)',
      body:
        '“Thứ lẩn khuất dưới cống ngầm mặc đồ bảo hộ mỏ rách nát, mũ gắn đèn trán chớp đỏ, tay kéo lê thanh sắt cào đất ken két.\n' +
        'Nó làm tắt ngấm đèn mỗi nơi nó đi qua và PHÁT CUỒNG LAO CỰC NHANH NẾU THẤY AI ĐI LẺ MỘT MÌNH! Tuyệt đối đi sát đồng đội và kích hoạt tuần tự các Trạm Phát Điện Dự Phòng #1 → #2 → #3 để mở cổng thủy lực!”',
    },
  ],
  32: [
    {
      id: 'ch4-l32-n1',
      code: 'HỒ SƠ #36',
      chapter: 4,
      title: 'Sổ Vận Hành Trạm Phát Điện',
      author: 'Tổ Cơ Điện Mỏ Số 4',
      body:
        '“Cổng sắt thủy lực lên mặt đất cần dòng điện nối tiếp từ chuỗi Trạm Phát Điện Dự Phòng. Phải khởi động đúng thứ tự #1 rồi mới tới #2, #3 (và #4 ở tầng cuối).\n' +
        'Tiếng máy dầu nổ vang rất xa — hãy cử người canh chừng thanh sắt kéo lê trong bóng tối!”',
    },
  ],
  33: [
    {
      id: 'ch4-l33-n1',
      code: 'HỒ SƠ #37',
      chapter: 4,
      title: 'Ghi Chép Địa Chất Về Mạch Sương Cổ',
      author: 'TS. Nguyễn Hoàng (Hồ sơ bổ sung 1994)',
      body:
        '“Mạch sương cổ không phải hiện tượng tự nhiên. Các vết khắc trên vách đá dưới đáy mỏ trùng khớp 100% với bốn ký hiệu phong ấn khắc trên bệ đá tại Căn Nhà Cổ giữa khu rừng phía trên.\n' +
        'Ai đó từ hàng trăm năm trước đã dùng rừng cây và bệ thờ để khóa chặt một Thực Thể bên dưới lòng đất — và mũi khoan năm 1987 lẫn Dự Án Sương Lặng đã vô tình làm nứt phong ấn đó.”',
    },
  ],
  34: [
    {
      id: 'ch4-l34-n1',
      code: 'HỒ SƠ #38',
      chapter: 4,
      title: 'Vỏ Pin Máy Quay Của Huy',
      author: 'Tìm thấy bên cạnh đường cống xả',
      body:
        '“Huy để lại ký hiệu mũi tên khắc bằng chìa khóa lên ống cống: ‘Tụi nó kéo tao về phía khu rừng cổ bên trên cửa xả! Mạch sương ở đây dẫn thẳng lên nền nhà cổ!’”',
    },
  ],
  35: [
    {
      id: 'ch4-l35-n1',
      code: 'HỒ SƠ #39',
      chapter: 4,
      title: 'Nhật Ký Ca Đêm Hầm Khai Thác Số 4',
      author: 'Công nhân Tư',
      body:
        '“Thằng Tùng tách khỏi tổ đi lấy cờ-lê ở kho thuốc nổ. Đèn mỏ dọc đường hầm bỗng vụt tắt từng bóng, rồi tiếng thanh sắt kéo rít lên điên dại. Khi chúng tôi chạy tới chỉ còn chiếc mũ vỡ chớp đèn đỏ lăn trên vũng nước.”',
    },
  ],
  36: [
    {
      id: 'ch4-l36-n1',
      code: 'HỒ SƠ #40',
      chapter: 4,
      title: 'Bản Vẽ Cống Thoát Nước Kết Nối Bệnh Viện',
      author: 'Sở Công Trình Ngầm',
      body:
        '“Ống xả tầng đáy của Bệnh Viện Ngầm đổ thẳng vào Hầm Mỏ Số 4. Nghĩa là những thứ bị nhốt dưới bệnh viện cũng có thể bò xuống đường hầm hẹp này bất cứ lúc nào...”',
    },
  ],
  37: [
    {
      id: 'ch4-l37-n1',
      code: 'HỒ SƠ #41',
      chapter: 4,
      title: 'Lá Thư Tuyệt Mệnh Trong Kho Thuốc Nổ',
      author: 'Tổ Trưởng Lâm (1987)',
      body:
        '“Chúng tôi đã thử đánh sập cửa hầm để chôn vùi mạch sương cổ, nhưng làn sương vẫn rỉ qua từng kẽ đá. Kẻ nào đi lên cửa xả phía bắc sẽ chạm thẳng vào bìa Rừng Sương Mù.”',
    },
  ],
  38: [
    {
      id: 'ch4-l38-n1',
      code: 'HỒ SƠ #42',
      chapter: 4,
      title: 'Dấu Chân Bùn Dẫn Lên Mặt Đất',
      author: 'Ghi nhận của Linh',
      body:
        '“Dấu giày của Huy vẫn còn mới — cậu ấy KHÔNG chết ở trường học! Có thứ gì đó cố tình dẫn Huy còn sống lên tận Căn Nhà Cổ trong rừng...”',
    },
  ],
  39: [
    {
      id: 'ch4-l39-n1',
      code: 'HỒ SƠ #43',
      chapter: 4,
      title: 'Tiếng Băng Gạc Và Tiếng Cào Sắt',
      author: 'Cảnh Báo Tầng Hầm Cuối',
      body:
        '“Cửa cống nối từ Bệnh Viện Ngầm ở tầng trên vừa sập vỡ! Phía trước không chỉ có tiếng thanh sắt cào đất của Bóng Đêm Hầm Mỏ... mà còn có tiếng thở khò khè ngoẹo đầu của Kẻ Mù Băng Gạc!”',
    },
  ],
  40: [
    {
      id: 'ch4-l40-n1',
      code: 'HỒ SƠ #44 — MÀN 40',
      chapter: 4,
      title: 'SONG QUÁI TRONG ĐƯỜNG HẦM HẸP!',
      author: 'Cảnh Báo Sinh Tử',
      body:
        '“CẢ BÓNG ĐÊM HẦM MỎ VÀ KẺ MÙ BĂNG GẠC ĐANG CÙNG RƯỢT ĐUỔI TRONG ĐƯỜNG HẦM!\n' +
        'Đi sát đồng đội để không kích hoạt cơn cuồng nộ của Bóng Đêm Hầm Mỏ, giữ bình tĩnh khi khởi động chuỗi Trạm Phát Điện và mở CỔNG SẮT THỦY LỰC thoát lên Rừng Sương Mù!”',
    },
  ],
};

// =========================================================================
// CHAPTER 5 (Màn 41–50): NHÀ CỔ & RỪNG SƯƠNG MÙ — SỰ THẬT & CÚ TWIST
// =========================================================================
const CHAPTER_5_NOTES = {
  41: [
    {
      id: 'ch5-l41-n1',
      code: 'HỒ SƠ #45',
      chapter: 5,
      title: 'Bia Đá Cổng Rừng Sương Mù',
      author: 'Khắc trên đá cổ phủ rêu',
      body:
        '“Nơi đây là nguồn gốc của lời nguyền Sương Lặng. Căn Nhà Cổ nhiều gian giữa khu rừng chết vốn là nơi trông giữ Lõi Phong Ấn nằm ngay trên đỉnh mạch sương cổ.\n' +
        'Muốn phá vỡ lời nguyền, phải tìm đủ các Mảnh Cổ Vật phát sáng mờ rải trong nhà cổ và rừng sương, đặt khớp đúng 4 ký hiệu trên Bệ Thờ Đá.”',
    },
    {
      id: 'ch5-l41-n2',
      code: 'HỒ SƠ #46',
      chapter: 5,
      title: 'Hồ Sơ Cuối Của TS. Nguyễn Hoàng',
      author: 'TS. Nguyễn Hoàng — Ghi chép trước khi mất tích',
      body:
        '“Thực Thể Rừng Sương không bước đi — nó lơ lửng cách mặt đất 30 phân trong tà áo choàng rách với ký hiệu đỏ sẫm trên ngực. Khi khuất tầm nhìn, nó tan thành khói đen dịch chuyển ngắn và làm nhiễu loạn chớp tắt đèn pin khi tiến lại gần.”',
    },
  ],
  42: [
    {
      id: 'ch5-l42-n1',
      code: 'HỒ SƠ #47',
      chapter: 5,
      title: 'Nhật Ký Chủ Nhân Căn Nhà Cổ',
      author: 'Gia phả bị đốt cháy một nửa',
      body:
        '“Lời nguyền cần vật thế mạng tự nguyện bước vào làn sương. Vì vậy Thực Thể chưa bao giờ giết ngay kẻ đầu tiên lạc vào — nó giam giữ kẻ đó ở Lõi Phong Ấn để dùng giọng nói và nỗi sợ của người đó gọi thêm những người bạn thân nhất bước tới...”',
    },
  ],
  43: [
    {
      id: 'ch5-l43-n1',
      code: 'HỒ SƠ #48',
      chapter: 5,
      title: 'Chiếc Điện Thoại Vỡ Màn Hình Của Huy',
      author: 'Tìm thấy dưới bậc thềm Gian Chính Nhà Cổ',
      body:
        '“Màn hình điện thoại của Huy đã vỡ nát từ 01:55 sáng — pin cạn 0% và KHÔNG HỀ CÓ SÓNG.\n' +
        'Nhưng lịch sử bộ nhớ tạm vẫn còn đoạn tin nhắn chưa từng được gửi đi lúc 02:14... Vậy AI đã gửi tin nhắn cầu cứu cho Minh, Linh, Khoa và An lúc 02:14 sáng?!”',
    },
  ],
  44: [
    {
      id: 'ch5-l44-n1',
      code: 'HỒ SƠ #49',
      chapter: 5,
      title: 'Mảnh Ghi Chép Trong Phòng Gương',
      author: 'Khoa (Ghi chú phân tích tín hiệu)',
      body:
        '“Tần số nhiễu sóng trong tin nhắn lúc 02:14 trùng khớp hoàn toàn với tần số 14,7 Hz của Dự Án Sương Lặng!\n' +
        'Cả đoạn tin nhắn cầu cứu lẫn tiếng gọi ở trường học đều là cái bẫy phát đi từ Thực Thể Rừng Sương!”',
    },
  ],
  45: [
    {
      id: 'ch5-l45-n1',
      code: 'HỒ SƠ #50',
      chapter: 5,
      title: 'Lời Khắc Đẫm Nước Mắt Của Huy',
      author: 'Huy (Khắc trên cột gỗ Phòng Thờ Cổ)',
      body:
        '“Tụi mày ơi, tao VẪN CÒN SỐNG! Nó không giết tao — nó nhốt tao vào Lõi Phong Ấn phía sau Cánh Cổng Chính!\n' +
        'Nó đã sao chép tin nhắn cầu cứu lúc 02:14 của tao và phát lặp lại để dụ cả bốn đứa tụi mày đi suốt từ trường học tới đây làm VẬT THẾ MẠNG thay thế phong ấn cho nó thoát ra ngoài!”',
    },
  ],
  46: [
    {
      id: 'ch5-l46-n1',
      code: 'HỒ SƠ #51',
      chapter: 5,
      title: 'Nghi Thức Giải Phong Ấn Ngược',
      author: 'Sách Cổ Thư Phòng',
      body:
        '“Bốn Mảnh Cổ Vật (Con Mắt, Chữ Thập, Trăng Khuyết, Tam Giác) khi đặt đúng ký hiệu lên Bệ Thờ Đá sẽ không thả Thực Thể ra — mà sẽ THIÊU RỤI LÕI SƯƠNG, cắt đứt xiềng xích giam giữ nạn nhân sống và mở toang Cánh Cổng Chính!”',
    },
  ],
  47: [
    {
      id: 'ch5-l47-n1',
      code: 'HỒ SƠ #52',
      chapter: 5,
      title: 'Cảnh Báo Về Đêm Tận',
      author: 'Ghi chú cuối của TS. Nguyễn Hoàng',
      body:
        '“Một khi tiến độ giải phong ấn vượt quá một nửa, Thực Thể sẽ cảm nhận được sự diệt vong và kích hoạt ĐÊM TẬN: cả khu rừng chìm trong sương đỏ máu và nó sẽ gọi Bóng Đen Hành Lang trở lại hợp lực truy sát!”',
    },
  ],
  48: [
    {
      id: 'ch5-l48-n1',
      code: 'HỒ SƠ #53',
      chapter: 5,
      title: 'Tiếng Gọi Thật Của Huy',
      author: 'Vọng ra từ sau Cánh Cổng Chính',
      body:
        '“Minh! Linh! Khoa! An! Lần này là tao thật! Đừng bỏ cuộc — chỉ còn hai khu rừng nữa thôi! Phá vỡ bệ phong ấn là cả năm đứa mình sẽ thoát ra trước bình minh!”',
    },
  ],
  49: [
    {
      id: 'ch5-l49-n1',
      code: 'HỒ SƠ #54',
      chapter: 5,
      title: 'Trước Ngưỡng Cửa Đêm Tận',
      author: 'Lời hứa của cả nhóm',
      body:
        '“Phía trước là Màn 50 — Lõi Phong Ấn của Nhà Cổ & Rừng Sương Mù. Hãy nâng cấp tối đa Đèn Pin, Thể Lực và chuẩn bị tinh thần đối đầu cả Thực Thể Rừng Sương lẫn Bóng Đen Hành Lang trong Đêm Tận!”',
    },
  ],
  50: [
    {
      id: 'ch5-l50-n1',
      code: 'HỒ SƠ #55 — MÀN KẾT',
      chapter: 5,
      title: 'LÕI PHONG ẤN — GIẢI CỨU HUY!',
      author: 'Mục Tiêu Cuối Cùng',
      body:
        '“Huy đang bị giam ngay phía sau Cánh Cổng Chính! Thu thập đủ các Mảnh Cổ Vật đặt lên Bệ Thờ Đá và giải hết cơ chế khóa.\n' +
        'CẨN THẬN: Ngay khi giải được quá nửa tiến độ, ĐÊM TẬN sẽ bùng nổ — sương mù hóa đỏ tối và Thực Thể Rừng Sương sẽ gọi thêm Bóng Đen Hành Lang săn đuổi liên tục cho tới khi cả nhóm phá cổng cứu Huy!”',
    },
  ],
};

const CHAPTER_NOTE_BANKS = {
  1: CHAPTER_1_NOTES,
  2: CHAPTER_2_NOTES,
  3: CHAPTER_3_NOTES,
  4: CHAPTER_4_NOTES,
  5: CHAPTER_5_NOTES,
};

export function getNotesForLevel(level) {
  const cfg = getLevelConfig(level);
  const bank = CHAPTER_NOTE_BANKS[cfg.chapter] || CHAPTER_1_NOTES;
  const notes = bank[cfg.level];
  if (notes && notes.length > 0) {
    return notes.map((n) => ({ ...n, level: cfg.level }));
  }
  return [
    {
      id: `note-l${cfg.level}-fallback`,
      code: `HỒ SƠ #C${cfg.chapter}-${cfg.stageInChapter}`,
      chapter: cfg.chapter,
      level: cfg.level,
      title: `Mảnh Ghi Chép — ${cfg.chapterInfo.shortName}`,
      author: 'Hồ sơ Dự Án Sương Lặng',
      body: `Dấu vết của Huy vẫn dẫn sâu hơn qua ${cfg.chapterInfo.shortName}. Hãy giữ vững đội hình và giải toàn bộ cơ chế khóa để tiến tiếp.`,
    },
  ];
}

export function getChapterIntro(level) {
  const cfg = getLevelConfig(level);
  const ch = cfg.chapterInfo;

  if (cfg.level === 10) {
    return {
      title: 'MÀN 10 — MẤT ĐIỆN TOÀN KHU',
      subtitle: 'Chương 1: Dư Âm Lớp Học • Cao Trào Trường Học',
      objectiveSummary:
        'Toàn bộ cầu dao trường học đã nổ! Đẩy lùi Bóng Đen Hành Lang và mở Cửa Hầm xuống Tầng Hầm Bệnh Viện (Chương 2).',
    };
  }
  if (cfg.level === 20) {
    return {
      title: 'MÀN 20 — BÁO ĐỘNG BỆNH VIỆN',
      subtitle: 'Chương 2: Tầng Hầm Bệnh Viện Cũ • Cao Trào Dự Án Sương Lặng',
      objectiveSummary:
        'Còi báo động bệnh viện hú vang kích động Kẻ Mù Băng Gạc! Hãy di chuyển khôn ngoan để kích hoạt Thang Máy Thoát Lên Mặt Đất.',
    };
  }
  if (cfg.level === 30) {
    return {
      title: 'MÀN 30 — RƯỢT ĐUỔI TẮT ĐÈN',
      subtitle: 'Chương 3: Chung Cư Hoang Sương Mù • Cao Trào',
      objectiveSummary:
        'Đèn hành lang đang nổ và tắt dần sau lưng bạn! Thoát khỏi Kẻ Giả Dạng và lao xuống Lối Hầm Ngầm Sang Chương 4.',
    };
  }
  if (cfg.level === 40) {
    return {
      title: 'MÀN 40 — SONG QUÁI HẦM MỎ',
      subtitle: 'Chương 4: Hầm Mỏ & Cống Ngầm • Cao Trào Mạch Sương Cổ',
      objectiveSummary:
        'Cả Bóng Đêm Hầm Mỏ và Kẻ Mù Băng Gạc cùng xuất hiện! Đừng tách lẻ — kích hoạt Trạm Phát Điện mở Cổng Sắt Thủy Lực lên mặt đất.',
    };
  }
  if (cfg.level === 50) {
    return {
      title: 'MÀN 50 — LÕI PHONG ẤN & ĐÊM TẬN',
      subtitle: 'Chương 5: Nhà Cổ & Rừng Sương Mù • Màn Kết Chiến Dịch',
      objectiveSummary:
        'Huy đang bị giam sau Cánh Cổng Chính! Đặt đủ Cổ Vật lên Bệ Thờ và sống sót qua Đêm Tận khi giải quá nửa tiến độ để giải cứu Huy!',
    };
  }

  const chapterTips = {
    1: `Tìm manh mối vụ đóng cửa 1994 và dấu vết máy quay của Huy. Soi đèn pin thẳng mặt Bóng Đen 0,8 giây để đẩy lùi.`,
    2: `Khám phá hồ sơ Dự Án Sương Lặng. Kẻ Mù Băng Gạc mù hoàn toàn nhưng cực nhạy âm thanh — hãy đi bộ nhẹ hoặc đứng im tắt đèn!`,
    3: `Cảnh giác giọng nói giả đồng đội của Kẻ Giả Dạng — nó không cầm đèn pin và KHÔNG BAO GIỜ hiện biểu tượng Ping [G]!`,
    4: `Đi sát đồng đội trong Hầm Mỏ! Bóng Đêm Hầm Mỏ làm tắt đèn xung quanh và lao cực nhanh nếu thấy ai đi lẻ.`,
    5: `Tìm Mảnh Cổ Vật đặt đúng ký hiệu lên Bệ Thờ Đá để cứu Huy! Cẩn thận Thực Thể Rừng Sương dịch chuyển ngắn và làm nhiễu đèn pin.`,
  };

  return {
    title: `MÀN ${cfg.level} — ${cfg.chapter === 1 ? 'DƯ ÂM LỚP HỌC' : ch.shortName.toUpperCase()}`,
    subtitle: ch.name,
    objectiveSummary: chapterTips[cfg.chapter] || `Giải đủ ${cfg.puzzleCount} cơ chế khóa để mở ${ch.exitName}.`,
  };
}

// =========================================================================
// CHAPTER TRANSITIONS (Triggered when completing Màn 10, 20, 30, 40)
// =========================================================================
export const CHAPTER_TRANSITIONS = {
  10: {
    completedLevel: 10,
    fromChapter: 1,
    toChapter: 2,
    badge: 'HOÀN THÀNH CHƯƠNG 1 • TIẾN VÀO CHƯƠNG 2',
    nextChapterTitle: 'CHƯƠNG 2: TẦNG HẦM BỆNH VIỆN CŨ',
    accentColor: '#5be09d',
    moodTint: 'rgba(18, 56, 36, 0.45)',
    paragraphs: [
      'Cánh cửa hầm sắt đóng sập lại ngay sau lưng, cắt đứt tiếng gào của Bóng Đen Hành Lang giữa ngôi trường bỏ hoang chìm trong bóng tối.',
      'Cầu thang bê tông ẩm ướt dẫn Minh, Linh, Khoa và An xuống sâu dưới sân trường — nơi ẩn giấu một khu bệnh viện ngầm bị niêm phong từ năm 1994 mang mật danh “Dự Án Sương Lặng”.',
      'Không khí đặc quánh mùi thuốc sát trùng cũ kỹ, ánh đèn xanh lục lập lòe… và giữa hành lang vang lên tiếng thở khò khè đang dò tìm từng bước chân.',
    ],
  },
  20: {
    completedLevel: 20,
    fromChapter: 2,
    toChapter: 3,
    badge: 'HOÀN THÀNH CHƯƠNG 2 • TIẾN VÀO CHƯƠNG 3',
    nextChapterTitle: 'CHƯƠNG 3: CHUNG CƯ HOANG SƯƠNG MÙ',
    accentColor: '#e8c48e',
    moodTint: 'rgba(66, 46, 26, 0.45)',
    paragraphs: [
      'Lồng thang máy rỉ sét rít lên giữa tiếng còi báo động đỏ điên cuồng, kéo cả nhóm thoát khỏi vòng vây của Kẻ Mù Băng Gạc dưới tầng hầm bệnh viện.',
      'Khi cửa sắt bật mở trên mặt đất, màn đêm vẫn bị nuốt chửng bởi sương dày — trước mắt họ là một khu chung cư hoang cô lập với những dãy hành lang dài bất tận và hàng chục cánh cửa gỗ hé mở.',
      'Từ sâu trong hành lang tầng hai, một giọng nói quen thuộc đến rợn người cất lên gọi tên từng đứa… nhưng không hề có ánh đèn pin nào đáp lại.',
    ],
  },
  30: {
    completedLevel: 30,
    fromChapter: 3,
    toChapter: 4,
    badge: 'HOÀN THÀNH CHƯƠNG 3 • TIẾN VÀO CHƯƠNG 4',
    nextChapterTitle: 'CHƯƠNG 4: HẦM MỎ & CỐNG NGẦM',
    accentColor: '#e09152',
    moodTint: 'rgba(64, 34, 20, 0.48)',
    paragraphs: [
      'Những bóng đèn cuối cùng của khu chung cư vỡ tan trong bóng tối ngay khi cả nhóm kịp bật nắp hầm kỹ thuật, bỏ lại Kẻ Giả Dạng sau lớp cửa sắt.',
      'Đường cống đá lạnh ngắt nối thẳng vào một hệ thống hầm mỏ bỏ hoang từ năm 1987 — nơi các công nhân năm xưa từng khoan trúng “Mạch Sương Cổ” sâu dưới lòng đất.',
      'Tiếng nước nhỏ giọt vọng khắp vách đá đen kịt, hòa lẫn tiếng kim loại nặng nề cào xước trên nền hầm… Tuyệt đối đừng tách khỏi đồng đội.',
    ],
  },
  40: {
    completedLevel: 40,
    fromChapter: 4,
    toChapter: 5,
    badge: 'HOÀN THÀNH CHƯƠNG 4 • CHƯƠNG CUỐI CÙNG',
    nextChapterTitle: 'CHƯƠNG 5: NHÀ CỔ & RỪNG SƯƠNG MÙ',
    accentColor: '#d95367',
    moodTint: 'rgba(72, 18, 30, 0.5)',
    paragraphs: [
      'Cổng sắt thủy lực gầm lên mở lối lên mặt đất, giúp nhóm bạn thoát khỏi cuộc truy sát kinh hoàng của song quái dưới đường hầm tối đen.',
      'Phía trên cửa xả là một khu rừng chết phủ kín sương dày, ôm lấy Căn Nhà Cổ nhiều gian — nơi khởi nguồn toàn bộ lời nguyền Sương Lặng và cũng là nơi chiếc điện thoại vỡ của Huy dẫn tới.',
      'Cú twist tàn khốc đã rõ: Huy vẫn còn sống bên trong Lõi Phong Ấn, và Thực Thể Rừng Sương đã lặp lại tin nhắn cầu cứu lúc 02:14 để dụ cả nhóm tới đây. Giờ là lúc kết thúc tất cả!',
    ],
  },
};

export function getChapterTransition(completedLevel) {
  return CHAPTER_TRANSITIONS[completedLevel] || null;
}

export const STORY_EPILOGUE = {
  title: 'BÌNH MINH TRÊN RỪNG SƯƠNG MÙ',
  subtitle: 'Phong ấn 50 màn đã tan vỡ — Giải cứu thành công Huy và chấm dứt Dự Án Sương Lặng!',
  subtitlesTimeline: [
    'Mảnh cổ vật cuối cùng vừa khớp vào Bệ Thờ Đá, một luồng sáng trắng bùng nổ xé toạc màn sương đỏ thẫm của Đêm Tận...',
    'Thực Thể Rừng Sương và Bóng Đen Hành Lang rú lên rồi tan rã thành tro khói dưới những tia nắng bình minh đầu tiên xuyên qua tán rừng chết.',
    'Cánh Cổng Chính mở toang — ngay bên trong Lõi Phong Ấn đã vỡ vụn, Minh, Linh, Khoa và An dìu Huy đứng dậy trong làn sương đang dần tan biến.',
    'Từ tin nhắn cầu cứu lúc 02:14 sáng đến hành trình xuyên qua Trường Học 1994, Bệnh Viện Ngầm, Chung Cư Hoang, Hầm Mỏ và Căn Nhà Cổ — không một ai bị bỏ lại phía sau.',
  ],
  epilogueText:
    'Khi mảnh cổ vật cuối cùng khớp vào Bệ Thờ Đá cổ và Cánh Cổng Chính mở toang, màn sương đỏ thẫm của Đêm Tận tan rã dưới những tia nắng bình minh đầu tiên.\n\n' +
    'Thực Thể Rừng Sương và Bóng Đen Hành Lang gầm lên lần cuối trước khi hóa thành làn khói mỏng biến mất vĩnh viễn theo mạch sương cổ bị niêm phong. Ngay phía sau lõi phong ấn đã vỡ vụn, Huy loạng choạng bước ra — vẫn còn sống sau đêm kinh hoàng bị giam cầm làm mồi nhử.\n\n' +
    'Minh, Linh, Khoa, An và Huy cùng nhau bước khỏi Khu Rừng Sương Mù khi ánh mặt trời đầu ngày xua tan hoàn toàn bí mật của “Dự Án Sương Lặng”. Cơn ác mộng 50 màn đã chính thức khép lại.',
};
