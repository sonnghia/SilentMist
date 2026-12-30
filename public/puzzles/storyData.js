// Vietnamese Horror Lore, Story Notes, and Chapter Introductions for Silent Mist (Levels 1..50)

import { MAX_LEVELS, getLevelConfig } from '../engine/constants.js';

// Handcrafted serialized lore for Chapter 1 (Levels 1-10): Trường Học Bỏ Hoang Sương Mù
const CHAPTER_1_NOTES = {
  1: [
    {
      id: 'c1-l1-n1',
      title: 'Trang Nhật Ký Rách Của Nam (#1)',
      author: 'Nam',
      body:
        'Ngày 14/10 — Mình đã leo qua hàng rào sau để vào Trường Trung Học Sương Mù như lời thách đố. Ngôi trường bị bỏ hoang suốt 12 năm nhưng đèn hành lang tầng một vẫn nhấp nháy một cách kỳ lạ. Minh, Linh, Khoa, An mà thấy tờ giấy này thì ĐỪNG ĐI SÂU HƠN. Cánh cổng sau vừa tự đóng sập rồi...',
    },
    {
      id: 'c1-l1-n2',
      title: 'Sổ Trực Phòng Bảo Vệ (Năm 2014)',
      author: 'Ông Hùng — Bảo vệ cũ',
      body:
        '23:40 — Sương mù tràn vào từ khu vườn sau nhanh bất thường. Mọi camera hành lang đều nhiễu trắng. Có bóng người cao bất thường đứng ở cuối dãy lớp 10A, hai tay dài chạm tận đầu gối. Khi tôi rọi thẳng đèn pin công suất lớn vào mặt nó, nó ôm mặt rít lên rồi lùi vào bóng tối.',
    },
  ],
  2: [
    {
      id: 'c1-l2-n1',
      title: 'Ghi Chú Vội Của Linh',
      author: 'Linh',
      body:
        'Mình tìm thấy móc khóa hình chiếc lá của Nam rơi ngay trước cửa Lớp 11B. Cậu ấy vẫn còn ở đâu đó trong dãy nhà này. Nhớ kỹ lời ghi trong sổ bảo vệ: khi nghe tiếng bước chân nặng trịch, hãy tắt đèn và chui ngay vào tủ sắt, đừng để nó thấy mình mở cửa tủ!',
    },
    {
      id: 'c1-l2-n2',
      title: 'Thông Báo Khẩn Của Nhà Trường',
      author: 'Ban Giám Hiệu',
      body:
        'Kể từ ngày 02/11/2014, toàn bộ học sinh và giáo viên tạm ngừng đến trường cho đến khi có thông báo mới. Hệ thống điện dự phòng ở các dãy phòng học sẽ tự động ngắt nếu cầu chì quá tải. Nghiêm cấm học sinh bén mảng tới khu vực cầu thang xuống hầm kỹ thuật.',
    },
  ],
  3: [
    {
      id: 'c1-l3-n1',
      title: 'Sổ Khám Bệnh Phòng Y Tế',
      author: 'Y tá Thảo',
      body:
        'Ba học sinh lớp 12C ngất xỉu cùng lúc trong thư viện. Các em đều mô tả một thực thể đen kịt cao hơn hai mét rưỡi, khuôn mặt phẳng lì chỉ có hai đốm sáng trắng mờ. Lạ hơn, các ký hiệu cổ vẽ bằng sơn phát quang trên tường chỉ hiện rõ khi chiếu thẳng luồng đèn pin vào.',
    },
    {
      id: 'c1-l3-n2',
      title: 'Mẩu Giấy Gấp Dưới Bàn Học',
      author: 'Nam',
      body:
        'Khoa ơi, nếu cậu đi cùng mọi người tới đây: tủ điện dãy này bị ai đó rút hết cầu chì rồi. Mình phải trốn trong tủ sắt suốt 20 phút khi thứ đó đi lướt qua. Hơi thở của nó lạnh như sương đêm, mỗi bước chân làm rung cả sàn gạch.',
    },
  ],
  4: [
    {
      id: 'c1-l4-n1',
      title: 'Bản Ghi Chép Kỹ Thuật Của Khoa',
      author: 'Khoa',
      body:
        'Hệ thống khóa từ của trường được nối chung mạch với các bảng ký hiệu huỳnh quang và hộp mật mã. Không thể phá khóa bằng lực — bắt buộc phải giải đủ toàn bộ cơ chế an ninh ở từng tầng thì chốt cửa thoát mới nhả ra. Tiết kiệm pin đèn pin, chiếu vào mặt con quái tốn pin gấp ba lần bình thường!',
    },
    {
      id: 'c1-l4-n2',
      title: 'Biên Bản Mất Tích Năm 2014',
      author: 'Cơ quan Điều tra Khu vực',
      body:
        'Hồ sơ số 09-SM: Vụ mất tích của 4 học sinh trực nhật đêm ngày 31/10/2014. Hiện trường không có dấu hiệu đột nhập, chỉ còn lại bốn chiếc cặp sách xếp ngay ngắn giữa hành lang và một vệt sương ẩm dẫn thẳng về phía Văn phòng Hiệu trưởng.',
    },
  ],
  5: [
    {
      id: 'c1-l5-n1',
      title: 'Trang Nhật Ký Rách Của Nam (#2)',
      author: 'Nam',
      body:
        'Mình bị thương nhẹ ở chân khi chạy qua Thư viện. Thứ đó nhạy tiếng động kinh khủng — hễ chạy nước rút hoặc thở dốc là nó lập tức đổi hướng lao tới. Mình đã nhét một ít xu kim loại cũ và vài viên pin ở hành lang, hy vọng nhóm Minh tìm thấy trước khi trời tối hẳn.',
    },
    {
      id: 'c1-l5-n2',
      title: 'Thư Tay Chưa Gửi Của Hiệu Trưởng',
      author: 'Hiệu trưởng Trần Minh Đức',
      body:
        'Tôi đã sai khi đồng ý cho nhóm nghiên cứu cũ mở lại đường hầm bên dưới móng trường. Thứ nằm trong lòng đất đó không phải hiện tượng khí tượng. Sương mù chỉ là lớp vỏ của nó. Tôi đã khóa chặt cửa hầm bằng hệ thống điện độc lập và giấu thẻ từ ở khu văn phòng.',
    },
  ],
  6: [
    {
      id: 'c1-l6-n1',
      title: 'Lời Nhắn Trên Tủ Sắt Của An',
      author: 'An',
      body:
        'Đừng tách lẻ quá xa! Nếu ai đó bị nó hạ gục, đừng hoảng loạn — chỉ cần dùng đèn pin đẩy lùi nó rồi giữ [E] bên cạnh đồng đội 2 giây là kéo dậy được (còn có 3 giây miễn sát thương để chạy thoát). Nhưng mỗi người chỉ chịu đựng tối đa 2 lần gục trong một khu vực thôi, lần thứ 3 sẽ không còn cơ hội đâu.',
    },
    {
      id: 'c1-l6-n2',
      title: 'Nhật Ký Thủ Thư',
      author: 'Cô Hạnh — Thư viện',
      body:
        'Những cuốn sách lịch sử địa phương nhắc tới ngôi trường này được xây đè lên một khu hầm tránh bom bỏ hoang từ thời trước. Vào những đêm sương dày, ai đi qua hành lang tầng trên đều nghe tiếng cào móng tay rất chậm vọng lên từ dưới nền nhà.',
    },
  ],
  7: [
    {
      id: 'c1-l7-n1',
      title: 'Bản Thảo Vẽ Bằng Phấn Của Nam',
      author: 'Nam',
      body:
        'Nó không giết mình ngay... cảm giác như nó đang lùa mình đi về một hướng nhất định. Mỗi lần mình định quay lại cổng chính thì các cánh cửa cũ lại kẹt cứng, chỉ còn lối dẫn xuống tầng hầm phía cuối dãy nhà là mở sẵn. Mình nghe thấy tiếng ai đó gọi tên mình dưới đó.',
    },
    {
      id: 'c1-l7-n2',
      title: 'Báo Cáo Sự Cố Lưới Điện',
      author: 'Tổ Bảo Trì Điện',
      body:
        'Cảnh báo: Biến áp chính tại khu C đang xuống cấp nghiêm trọng. Nếu toàn bộ phụ tải bị chập, toàn trường sẽ rơi vào trạng thái MẤT ĐIỆN HOÀN TOÀN. Khi đó ánh sáng duy nhất chỉ còn lại đèn pin cầm tay.',
    },
  ],
  8: [
    {
      id: 'c1-l8-n1',
      title: 'Tờ Ghi Chép Của Minh',
      author: 'Minh',
      body:
        'Chúng ta đang rất gần khu văn phòng cuối dãy rồi. Dưới sàn có vết kéo lê và mảnh áo khoác màu xám của Nam. Dù thứ đó đang rình ở ngay phía trước, cả nhóm đã hứa sẽ không bỏ lại Nam một mình. Dùng phím [G] đánh dấu vị trí manh mối để cả đội phối hợp nhanh hơn!',
    },
    {
      id: 'c1-l8-n2',
      title: 'Hồ Sơ Niêm Phong — Phòng Hiệu Trưởng',
      author: 'Hội đồng Kỷ luật 2014',
      body:
        'Tất cả nhân chứng đều khẳng định Bóng Đen Hành Lang sợ ánh sáng cường độ cao chiếu trực tiếp vào hai điểm sáng trên đầu nó. Tuy nhiên, càng tiến gần cửa hầm, nó càng trở nên hung hãn và hồi phục sau choáng nhanh hơn rõ rệt.',
    },
  ],
  9: [
    {
      id: 'c1-l9-n1',
      title: 'Trang Nhật Ký Rách Của Nam (#3)',
      author: 'Nam',
      body:
        'Pin điện thoại mình chỉ còn 2%. Mình đang ở ngay sát cầu thang dẫn xuống Cửa Hầm Kỹ Thuật. Đèn trên trần vừa nổ tung từng bóng một. Nếu mọi người đọc được trang này, hãy chuẩn bị tinh thần: khu vực tiếp theo không còn một ngọn đèn nào sáng nữa đâu...',
    },
    {
      id: 'c1-l9-n2',
      title: 'Cảnh Báo Đỏ — Phòng Điều Khiển',
      author: 'Hệ thống An ninh Tự động',
      body:
        'PHÁT HIỆN QUÁ TẢI TOÀN KHU VỰC. Đèn hành lang và đèn phòng học tại Khu Cuối (Màn 10) đã bị ngắt hoàn toàn. Bóng Đen đang ở trạng thái săn mồi cao độ. Hãy kiểm tra pin dự phòng trước khi bước qua cánh cửa tiếp theo.',
    },
  ],
  10: [
    {
      id: 'c1-l10-n1',
      title: 'Mảnh Giấy Trong Ba Lô Của Nam',
      author: 'Nam',
      body:
        'Mình đánh rơi ba lô lúc chạy khỏi nó trong bóng tối! Nó đã kéo cánh cửa hầm mở ra và biến mất xuống dưới. Mình buộc phải đi theo vì trên tường hầm có dấu tay của những học sinh mất tích năm xưa. Minh, Linh, Khoa, An — mở Cửa Hầm Xuống Chương 2 và đuổi theo mình nhé!',
    },
    {
      id: 'c1-l10-n2',
      title: 'Bản Ghi Cuối Của Ông Bảo Vệ',
      author: 'Ông Hùng',
      body:
        'Điện tắt hết rồi. Bóng tối đặc quánh như mực, chỉ có hai con mắt trắng đục của nó lơ lửng giữa hành lang. Muốn mở Cửa Hầm thép xuống bên dưới, bắt buộc phải khôi phục đủ mạch cầu chì, mã khóa, ký hiệu phát quang và thẻ từ. Cầu trời cho các cháu thoát kịp...',
    },
    {
      id: 'c1-l10-n3',
      title: 'Dòng Chữ Cào Trên Cánh Cửa Hầm',
      author: 'Không rõ',
      body:
        'NGÔI TRƯỜNG CHỈ LÀ LỚP VỎ. BÊN DƯỚI LÀ TẦNG HẦM BỆNH VIỆN BỊ NIÊM PHONG TỪ NĂM 1994.',
    },
  ],
};

// Handcrafted serialized lore for Chapter 2 (Levels 11-20): Tầng Hầm Bệnh Viện Cũ
const CHAPTER_2_NOTES = {
  11: [
    {
      id: 'c2-l11-n1',
      title: 'Biên Bản Phong Tỏa Bệnh Viện Ngầm (1994)',
      author: 'Sở Y Tế Khu Vực — 1994',
      body:
        'Lệnh khẩn ngày 19/11/1994: Niêm phong toàn bộ Khu Điều Trị Ngầm B1–B3 bên dưới móng trường cũ sau sự cố rò rỉ sương mù. Toàn bộ hồ sơ bệnh nhân Khu Cách Ly bị khóa kín. Mọi lối thông lên mặt đất ngoại trừ Thang Máy Hàng đều bị đổ bê tông.',
    },
    {
      id: 'c2-l11-n2',
      title: 'Cảnh Báo Đẫm Mực Của Nam (#4)',
      author: 'Nam',
      body:
        'Minh, Linh, Khoa, An — nghe kỹ! Thứ lảng vảng dưới hầm bệnh viện này KHÔNG PHẢI Bóng Đen trên trường! Nó quấn kín băng gạc quanh đầu, HOÀN TOÀN BỊ MÙ nên ĐÈN PIN KHÔNG LÀM CHOÁNG ĐƯỢC NÓ ĐÂU! Nhưng tai nó thính đến rợn người — đứng yên và tắt đèn thì nó sẽ đi lướt qua mà không hay biết!',
    },
  ],
  12: [
    {
      id: 'c2-l12-n1',
      title: 'Sổ Trực Y Tá Phòng Cấp Cứu Ngầm',
      author: 'Điều dưỡng Hằng (1994)',
      body:
        'Bệnh nhân buồng số 04 đã tự xé mắt mình sau ba đêm nghe tiếng thì thầm từ ống hơi nước. Chúng tôi phải quấn băng gạc kín mặt ông ta. Từ hôm đó, chỉ cần một tiếng mở cửa hay tiếng van hơi xì nhẹ, ông ta liền ngoẹo đầu lắng nghe rồi lao tới với tốc độ kinh hoàng.',
    },
    {
      id: 'c2-l12-n2',
      title: 'Ghi Chú Kỹ Thuật Nồi Hơi',
      author: 'Khoa',
      body:
        'Áp suất ống hơi nước tầng hầm đang chặn mạch điện cửa thoát. Phải vặn khóa đủ các van hơi màu đỏ rải rác trong các phòng. CẨN THẬN: mỗi lần khóa van sẽ phát ra tiếng xì hơi cực lớn — khóa xong hãy lập tức đi nhẹ hoặc chui vào tủ sắt trước khi Kẻ Mù lao tới!',
    },
  ],
  13: [
    {
      id: 'c2-l13-n1',
      title: 'Hồ Sơ Điện Lực Bệnh Viện 1994',
      author: 'Kỹ sư Trực Ca Dũng',
      body:
        'Để tránh bệnh nhân nghịch bảng cầu dao tổng, toàn bộ thứ tự 4 công tắc màu (Đỏ, Xanh Lục, Vàng, Xanh Dương) được vẽ tách biệt lên Bảng Trắng đặt ở phòng khác. Gạt sai màu sẽ gây tia lửa nổ tách lớn — tuyệt đối đừng đoán bừa khi Kẻ Mù đang ở gần!',
    },
    {
      id: 'c2-l13-n2',
      title: 'Mảnh Băng Gạc Có Chữ Viết Tay',
      author: 'Nam',
      body:
        'Mình bị Kẻ Mù dồn vào Phòng Phẫu Thuật Cũ. Khi mình nín thở đứng im sát góc tường và tắt đèn pin, nó nghiêng đầu khụt khịt cách mình chưa đầy hai mét rồi bỏ đi. Đừng bao giờ chạy gần nó trừ khi bị dồn vào đường cùng!',
    },
  ],
  14: [
    {
      id: 'c2-l14-n1',
      title: 'Bệnh Án Bị Xé — Buồng Cách Ly',
      author: 'Bác sĩ Trưởng Hoàng (1994)',
      body:
        'Đèn huỳnh quang tầng hầm chuyển sắc xanh vàng ố bẩn từ khi nấm mốc phủ kín trần. Sương mù ở tầng B2 đặc đến mức đèn pin chỉ chiếu xa được vài bước. Nhiều nhân viên trực đêm khẳng định nghe tiếng bước chân khập khiễng của bệnh nhân mất tích.',
    },
    {
      id: 'c2-l14-n2',
      title: 'Lời Nhắn Của Linh Cho Cả Nhóm',
      author: 'Linh',
      body:
        'Mình nhặt được ống nghe cũ cùng vết giày của Nam trước cửa Kho Dược Phẩm. Cậu ấy đang tìm cách khôi phục nguồn điện cho Thang Máy Thoát Lên Mặt Đất. Cả đội nhớ đóng mở cửa thật cẩn thận — tiếng bản lề rít vang rất xa dưới hầm!',
    },
  ],
  15: [
    {
      id: 'c2-l15-n1',
      title: 'Nhật Ký Nhà Xác Hầm B2',
      author: 'Nhân viên Pháp y Sơn',
      body:
        'Ngày 12/11/1994: Ba ngăn tủ lạnh tự mở toang dù khóa chốt vẫn còn nguyên. Không có dấu chân rời đi — chỉ có mùi thuốc sát trùng hòa với băng gạc mục nát nồng nặc khắp hành lang.',
    },
    {
      id: 'c2-l15-n2',
      title: 'Trang Nhật Ký Của Nam (#5)',
      author: 'Nam',
      body:
        'Nửa đường qua tầng hầm bệnh viện rồi! Mình tìm thấy sơ đồ Thang Máy Hàng dẫn thẳng ra khu Chung Cư cũ phía sau đồi. Nhưng đường ống hơi và bảng điện màu ở khu sâu này phức tạp hơn hẳn. Nhớ nhìn kỹ bảng trắng trong các phòng khám!',
    },
  ],
  16: [
    {
      id: 'c2-l16-n1',
      title: 'Thông Báo Quy Chế Im Lặng',
      author: 'Ban Quản Trị Bệnh Viện Ngầm',
      body:
        'Cảnh báo an toàn: Mọi tiếng chạy nước rút, tiếng thở hổn hển khi kiệt sức hoặc tiếng gạt sai cầu dao đều dội vang qua các hành lang gạch ẩm. Khi nghe tiếng ngoẹo cổ răng rắc gần kề, HÃY ĐỨNG YÊN TUYỆT ĐỐI.',
    },
    {
      id: 'c2-l16-n2',
      title: 'Bản Ghi Chép Của An',
      author: 'An',
      body:
        'Khoa bảo dưới hầm này đèn pin không cản được Kẻ Mù, nhưng mình vẫn cần ánh sáng để đọc sơ đồ bảng trắng và tìm van hơi. Mẹo nhỏ: soi nhanh xác định vị trí rồi tắt đèn di chuyển chậm nếu nghe tiếng nó rên ở hành lang bên cạnh.',
    },
  ],
  17: [
    {
      id: 'c2-l17-n1',
      title: 'Tờ Lệnh Điều Chuyển Dược Phẩm (1994)',
      author: 'Kho Dược Phẩm B2',
      body:
        'Toàn bộ thuốc an thần liều cao đã được chuyển xuống Phòng Phẫu Thuật nhưng không còn tác dụng lên đối tượng quấn băng. Đối tượng hoàn toàn mất thị giác nhưng phản ứng ngay lập tức với bất kỳ rung động âm thanh nào trong bán kính gần ba mươi mét.',
    },
    {
      id: 'c2-l17-n2',
      title: 'Ghi Chú Vội Của Minh',
      author: 'Minh',
      body:
        'Thẻ từ bác sĩ hầm của Nam rơi một nửa cạnh quầy hồ sơ. Cậu ấy còn sống và đang tiến rất gần trục thang máy! Chia nhau tìm bảng trắng sơ đồ màu và van hơi, nhớ dùng phím [G] báo vị trí an toàn cho cả nhóm.',
    },
  ],
  18: [
    {
      id: 'c2-l18-n1',
      title: 'Biên Bản Chập Hệ Thống Báo Động',
      author: 'Tổ Bảo Trì 1994',
      body:
        'Còi báo động khẩn cấp tầng B3 đang bị kẹt rơ-le. Nếu nguồn điện thang máy được kích hoạt ở khu cuối, toàn bộ còi hú và đèn báo động đỏ sẽ tự động kích hoạt liên tục — chắc chắn sẽ chọc giận mọi thứ còn mắc kẹt trong bóng tối.',
    },
    {
      id: 'c2-l18-n2',
      title: 'Mảnh Giấy Trong Phòng Nồi Hơi',
      author: 'Nam',
      body:
        'Các ống hơi nước gần sảnh thang máy rò rỉ dữ dội quá. Mỗi lần mình khóa một van, tiếng hú lại gọi Kẻ Mù lao thẳng tới. Phải phối hợp đánh lạc hướng hoặc trốn thật nhanh!',
    },
  ],
  19: [
    {
      id: 'c2-l19-n1',
      title: 'Trang Nhật Ký Của Nam (#6)',
      author: 'Nam',
      body:
        'Chỉ còn một khu vực nữa là tới trục Thang Máy Thoát Lên Mặt Đất! Nhưng mình lỡ chạm vào cầu dao phụ làm mạch báo động bệnh viện bắt đầu rít lên. Màn tiếp theo chắc chắn còi báo động sẽ hú vang không ngừng — chuẩn bị sẵn nước tăng lực đi mọi người!',
    },
    {
      id: 'c2-l19-n2',
      title: 'Lời Cảnh Báo Cuối Của Bác Sĩ Hoàng',
      author: 'Bác sĩ Trưởng Hoàng',
      body:
        'Đừng để tiếng còi báo động làm các bạn mất bình tĩnh. Khi đèn đỏ chớp liên hồi, Kẻ Mù Băng Gạc sẽ điên cuồng lao về phía âm thanh và hành lang trung tâm. Hoàn thành thật nhanh van hơi và bảng điện màu rồi vào ngay thang máy!',
    },
  ],
  20: [
    {
      id: 'c2-l20-n1',
      title: 'CẢNH BÁO KHẨN: BÁO ĐỘNG BỆNH VIỆN',
      author: 'Hệ Thống An Ninh Bệnh Viện 1994',
      body:
        'BÁO ĐỘNG ĐỎ KÍCH HOẠT TOÀN TẦNG HẦM! Đèn khẩn cấp nhấp nháy đỏ và còi báo động hú liên hồi đang kích động Kẻ Mù Băng Gạc săn mồi dữ dội khắp các hành lang! Nhanh chóng khóa van hơi, giải bảng điện màu và chạy vào Thang Máy Thoát Lên Mặt Đất!',
    },
    {
      id: 'c2-l20-n2',
      title: 'Lời Nhắn Của Nam Dán Trước Cửa Thang Máy',
      author: 'Nam',
      body:
        'Mình đã lên được mặt đất qua thang máy hàng rồi — bên trên là một khu Chung Cư Hoang bị bao phủ bởi sương mù trắng xóa! Cố vượt qua cơn điên của Kẻ Mù trong tiếng còi báo động này nhé, hẹn gặp các cậu ở Chương 3!',
    },
  ],
};

// Handcrafted serialized lore for Chapter 3 (Levels 21-30): Chung Cư Hoang Sương Mù
const CHAPTER_3_NOTES = {
  21: [
    {
      id: 'c3-l21-n1',
      title: 'Sổ Lễ Tân Chung Cư Sương Mù',
      author: 'Quản lý Chung Cư — Ông Thành',
      body:
        'Ngày 03/12: Sương mù cô lập hoàn toàn con đường duy nhất dẫn ra thị trấn. Khách trọ ở các phòng 201–208 liên tục phàn nàn có người giống hệt bạn cùng phòng đứng ngoài hành lang gọi tên họ bằng giọng nói y đúc — nhưng khi mở cửa ra thì cánh tay kẻ đó vặn xoắn kỳ dị.',
    },
    {
      id: 'c3-l21-n2',
      title: 'Cảnh Báo Khẩn Của Nam (#7)',
      author: 'Nam',
      body:
        'Thoát khỏi tầng hầm bệnh viện rồi nhưng khu Chung Cư Hoang này còn đáng sợ hơn! Có một thực thể gọi là KẺ GIẢ DẠNG: nó có vóc dáng y hệt người, tự mở cửa phòng, bắt chước tiếng bước chân và giọng gọi đồng đội... NHƯNG NÓ KHÔNG CẦM ĐÈN PIN, KHÔNG CÓ TÊN TRÊN ĐẦU VÀ KHÔNG BAO GIỜ CÓ BIỂU TƯỢNG PING [G]!',
    },
  ],
  22: [
    {
      id: 'c3-l22-n1',
      title: 'Tờ Giấy Nhét Dưới Khe Cửa Phòng 202',
      author: 'Cư dân Phòng 202',
      body:
        'Đừng tin giọng gọi "Ở đây này..." hay "Nhanh lên, qua bên này..." phát ra từ cuối hành lang! Hôm qua tôi chạy theo tiếng bước chân tưởng của anh hàng xóm, đến khi tiến sát mới thấy khuôn mặt nó chỉ là một mảng đen đặc, cổ tay bẻ ngược răng rắc.',
    },
    {
      id: 'c3-l22-n2',
      title: 'Ghi Chú Phối Hợp Của Linh',
      author: 'Linh',
      body:
        'Mọi người nhớ quy ước của đội: hễ muốn gọi nhau hãy bấm phím [G] tạo Ping 3D! Nếu nghe tiếng gọi hoặc tiếng bước chân ở hành lang bên cạnh mà KHÔNG thấy dấu Ping [G] và KHÔNG thấy luồng đèn pin — ĐÓ LÀ KẺ GIẢ DẠNG, CHẠY NGAY!',
    },
  ],
  23: [
    {
      id: 'c3-l23-n1',
      title: 'Nhật Ký Nhân Viên Phòng Giặt Là',
      author: 'Chị Loan — Giặt là',
      body:
        'Các cánh cửa gỗ của dãy phòng ngủ cứ tự mở toang mỗi lần tôi quay lưng. Ban đầu tôi tưởng gió lùa, cho đến khi nhìn thấy một bóng người mặc áo khoác tối màu thản nhiên vặn nắm cửa Phòng 204 rồi biến mất vào trong.',
    },
    {
      id: 'c3-l23-n2',
      title: 'Dấu Chân Bùn Của Nam',
      author: 'Minh',
      body:
        'Vết bùn từ tầng hầm bệnh viện của Nam kéo dài từ Sảnh Lễ Tân qua dãy phòng ngủ hướng về phía Lối Hầm Ngầm Sang Chương 4. Kiểm tra kỹ từng phòng số 201–308 — rất nhiều manh mối và công tắc ẩn sau những cánh cửa gỗ đó!',
    },
  ],
  24: [
    {
      id: 'c3-l24-n1',
      title: 'Biên Bản Mất Tích Của Khách Trọ Phòng 205',
      author: 'Ban Quản Lý Chung Cư',
      body:
        'Khách phòng 205 biến mất lúc 02:15 sáng. Camera sảnh ghi lại cảnh nạn nhân bước ra khỏi phòng vì nghe tiếng ai đó gõ cửa gọi tên mình. Kẻ đứng ngoài hành lang bước đi hệt như người thường cho tới khi tiến lại gần dưới 8 mét thì hai cánh tay đột ngột co giật vặn xoắn.',
    },
    {
      id: 'c3-l24-n2',
      title: 'Ghi Chép Của Khoa Về Lưới Điện Chung Cư',
      author: 'Khoa',
      body:
        'Ánh đèn vàng cũ ở đây yếu và hay chập chờn. Khi chơi một mình hay đi tách nhóm, tuyệt đối đừng đứng lưng về phía cửa đóng — Kẻ Giả Dạng biết mở cửa gỗ rất nhanh đấy!',
    },
  ],
  25: [
    {
      id: 'c3-l25-n1',
      title: 'Trang Nhật Ký Của Nam (#8)',
      author: 'Nam',
      body:
        'Mình suýt bị nó lừa ở hành lang Phòng 206! Nó gọi tên mình bằng giọng hệt như giọng Minh. May mà mình kịp nhìn kỹ: nó chẳng có ánh đèn pin nào cả, mặt tối om như hố đen. Mình sập cửa gỗ lại và chui vào tủ sắt mới thoát được.',
    },
    {
      id: 'c3-l25-n2',
      title: 'Nội Quy Khẩn Cấp Khu Nội Trú',
      author: 'Ông Thành',
      body:
        '1. Luôn kiểm tra ánh đèn pin của người đối diện. 2. Không trả lời tiếng thì thầm không rõ nguồn gốc. 3. Nếu thấy bóng người đứng im cuối hành lang với cánh tay co quắp bất thường, hãy tắt đèn hoặc chạy sang nhánh hành lang khác ngay lập tức.',
    },
  ],
  26: [
    {
      id: 'c3-l26-n1',
      title: 'Bức Thư Chưa Gửi Ở Phòng 301',
      author: 'Không rõ',
      body:
        'Những hành lang của khu chung cư này dài như vô tận trong sương mù. Mọi căn phòng đều có giường ngủ, tủ đồ giống hệt nhau khiến ta rất dễ mất phương hướng khi bị rượt đuổi. Hãy ghi nhớ số phòng khi đi tìm sơ đồ màu và thẻ từ.',
    },
    {
      id: 'c3-l26-n2',
      title: 'Lời Nhắn Của An',
      author: 'An',
      body:
        'Kẻ Giả Dạng chịu ánh sáng đèn pin lì lợm hơn Bóng Đen ở trường học nhiều — chiếu đèn chỉ làm nó chựng lại chớp nhoáng thôi. Cách sống sót tốt nhất là nhận diện sớm (không Ping G, không đèn pin), giữ khoảng cách và tận dụng vòng hành lang cắt đuôi nó!',
    },
  ],
  27: [
    {
      id: 'c3-l27-n1',
      title: 'Sổ Ghi Chép Trực Đêm Tầng 3',
      author: 'Bảo vệ Chung Cư',
      body:
        '03:10 — Toàn bộ bóng đèn dọc hành lang Tây bắt đầu nổ lốp bốp theo đúng đường tôi đi qua. Mỗi bước tôi chạy về phía trước, bóng đèn ngay phía sau lưng lại lóe sáng rồi tắt ngúm vĩnh viễn.',
    },
    {
      id: 'c3-l27-n2',
      title: 'Mẩu Giấy Gấp Trên Bàn Đầu Giường',
      author: 'Nam',
      body:
        'Lối Hầm Ngầm Sang Chương 4 nằm ở cuối cánh nhà phía sau khu chung cư. Mình đã nhìn thấy biển chỉ dẫn dẫn xuống hệ thống hầm mỏ & cống ngầm cũ bên dưới thung lũng. Cố lên mọi người, đừng để tiếng gọi giả làm lạc đội hình!',
    },
  ],
  28: [
    {
      id: 'c3-l28-n1',
      title: 'Cảnh Báo Quá Tải Dây Dẫn Hành Lang',
      author: 'Kỹ thuật Điện Chung Cư',
      body:
        'Đường dây chiếu sáng tầng cuối đã mục nát nghiêm trọng. Bất kỳ dòng rò nào từ thực thể trong sương cũng sẽ khiến từng bóng đèn hành lang chập cháy nổ liên tiếp ngay sau lưng người đi qua.',
    },
    {
      id: 'c3-l28-n2',
      title: 'Ghi Chép Của Minh',
      author: 'Minh',
      body:
        'Chiếc vòng tay của Nam vướng ngay tay nắm cửa Phòng 304. Cậu ấy chỉ đi trước chúng ta vài phút thôi! Giữ chặt pin dự phòng và nước tăng lực — cảm giác khu cuối của chung cư này sẽ là một cuộc rượt đuổi nghẹt thở.',
    },
  ],
  29: [
    {
      id: 'c3-l29-n1',
      title: 'Trang Nhật Ký Của Nam (#9)',
      author: 'Nam',
      body:
        'Kẻ Giả Dạng không còn giả vờ từ từ nữa — nó đã phát hiện ra chúng ta sắp chạm tới Lối Hầm Ngầm! Đèn hành lang phía sau mình vừa nổ lách tách tắt tối om từng bóng một. Màn tiếp theo hãy chạy thật nhanh, đừng ngoái lại!',
    },
    {
      id: 'c3-l29-n2',
      title: 'Lời Dặn Cuối Của Ông Thành',
      author: 'Quản lý Chung Cư',
      body:
        'Nếu đèn hành lang phía sau lưng các cháu bắt đầu chớp rồi nổ tắt dần, có nghĩa là Kẻ Giả Dạng đang ở chế độ săn đuổi toàn lực. Đừng chần chừ mở khóa cửa thoát — bóng tối đang nuốt chửng cả khu chung cư!',
    },
  ],
  30: [
    {
      id: 'c3-l30-n1',
      title: 'CẢNH BÁO: HÀNH LANG TẮT ĐÈN DẦN',
      author: 'Minh & Khoa',
      body:
        'ĐÈN HÀNH LANG ĐANG NỔ TẮT DẦN NGAY SAU LƯNG CHÚNG TA! Kẻ Giả Dạng đang rượt đuổi với tốc độ cực cao và mở tung mọi cánh cửa cản đường! Hoàn thành nhanh các ổ khóa, xác nhận đồng đội bằng Ping [G] và lao xuống Lối Hầm Ngầm Sang Chương 4!',
    },
    {
      id: 'c3-l30-n2',
      title: 'Mảnh Giấy Của Nam Tại Cửa Hầm Sau',
      author: 'Nam',
      body:
        'Mình đã lọt qua được Lối Hầm Ngầm dẫn xuống khu Hầm Mỏ & Cống Ngầm cũ! Đừng để bóng tối phía sau đuổi kịp các cậu — mở cửa hầm ngay khi hoàn tất giải đố!',
    },
  ],
};

// Handcrafted serialized lore for Chapter 4 (Levels 31-40): Hầm Mỏ & Cống Ngầm
// Mine collapse, Nam heading toward the misty forest, warning NEVER to walk alone near "Bóng Đêm Hầm Mỏ", Màn 40 dual-monster.
const CHAPTER_4_NOTES = {
  31: [
    {
      id: 'c4-l31-n1',
      title: 'Biên Bản Sập Hầm Mỏ Số 4 (Năm 1987)',
      author: 'Ban Quản Lý Mỏ Thung Lũng',
      body:
        'Ngày 08/09/1987: Tổ đào số 4 khoan trúng một mạch hang ngầm bốc sương lạnh thông thẳng sang hệ thống cống thoát nước cũ. Bảy công nhân bị mắc kẹt không thể cứu hộ. Đội trưởng đội mỏ biến mất cùng thanh xà beng sắt và chiếc đèn đội đầu nhấp nháy đỏ.',
    },
    {
      id: 'c4-l31-n2',
      title: 'Cảnh Báo Máu Của Nam (#10)',
      author: 'Nam',
      body:
        'Minh, Linh, Khoa, An — TUYỆT ĐỐI ĐỪNG TÁCH ĐI MỘT MÌNH TRONG HẦM MỎ NÀY! Thứ ở dưới đây là BÓNG ĐÊM HẦM MỎ: nó cao to lực lưỡng, đèn mũ nhấp nháy đỏ, kéo lê thanh sắt cào nền đá và LÀM TẮT NGỤM MỌI BÓNG ĐÈN XUNG QUANH NÓ! Hễ ai đi lẻ tách nhóm, nó sẽ nổi điên lao nhanh gấp rưỡi!',
    },
  ],
  32: [
    {
      id: 'c4-l32-n1',
      title: 'Hướng Dẫn Vận Hành Trạm Phát Điện Dự Phòng',
      author: 'Kỹ sư Mỏ Trần Quang',
      body:
        'Cổng Sắt Thủy Lực dẫn lên khu Rừng Sương Mù đòi hỏi điện áp khởi động tuần tự. BẮT BUỘC kích hoạt các Trạm Phát Điện Dự Phòng theo ĐÚNG THỨ TỰ #1 → #2 → #3 (và #4 ở tầng cuối). Bấm sai thứ tự máy sẽ không vào tải, còn tiếng máy nổ diesel sẽ vang dội khắp đường hầm!',
    },
    {
      id: 'c4-l32-n2',
      title: 'Ghi Chú Của Khoa Trong Cống Ngầm Khu A',
      author: 'Khoa',
      body:
        'Tầm nhìn trong hầm mỏ và cống ngầm cực kỳ hạn chế vì hơi nước và sương đen. Nếu thấy đèn lồng vàng trên trần đột ngột tối sầm lại kèm tiếng kim loại cào sàn "két... két..." — Bóng Đêm Hầm Mỏ đang ở trong bán kính chưa đầy 9 mét! Hãy bám sát đồng đội!',
    },
  ],
  33: [
    {
      id: 'c4-l33-n1',
      title: 'Nhật Ký Công Nhân Trạm Bơm Nước',
      author: 'Anh Tư — Thợ mỏ',
      body:
        'Nước cống rỉ xuống từng giọt vang vọng làm tôi không phân biệt nổi tiếng bước chân nữa. Hôm qua thằng Bình tách đoàn đi kiểm tra Kho Thuốc Nổ một mình — chúng tôi chỉ kịp thấy ánh đèn đỏ nhấp nháy lướt qua rồi tiếng thanh sắt đập vang rợn người.',
    },
    {
      id: 'c4-l33-n2',
      title: 'Dấu Phấn Trắng Của Nam Trên Cột Gỗ',
      author: 'Nam',
      body:
        'Mình tìm thấy bản đồ thoát hiểm: qua khỏi hệ thống Cống Ngầm này là Cổng Sắt Thủy Lực mở thẳng lên sườn đồi có căn Nhà Cổ giữa Rừng Sương Mù. Mình nghe thấy tiếng chuông gió cổ vọng xuống từ khe thông gió trên cao!',
    },
  ],
  34: [
    {
      id: 'c4-l34-n1',
      title: 'Sổ Kiểm Kê Kho Thuốc Nổ Cũ',
      author: 'Tổ An Toàn Mỏ 1987',
      body:
        'Các thanh gỗ chống hầm đang mục dần vì độ ẩm cống ngầm. Tuyệt đối không gây tiếng nổ lớn. Khi đèn mũ đỏ xuất hiện trong màn sương đen, hai người đứng cạnh nhau sẽ khiến sinh vật đó chùn bước hơn hẳn so với một nạn nhân đơn độc.',
    },
    {
      id: 'c4-l34-n2',
      title: 'Lời Nhắn Của Linh',
      author: 'Linh',
      body:
        'Đi theo cặp hai người hoặc đi chung cả nhóm 4 nhé! Mỗi lần khởi động Trạm Phát Điện #1, #2, #3 đều gây tiếng ầm lớn — một người bật máy, người còn lại soi đèn cảnh giới đường hầm giúp nhau rút lui an toàn!',
    },
  ],
  35: [
    {
      id: 'c4-l35-n1',
      title: 'Trang Nhật Ký Của Nam (#11)',
      author: 'Nam',
      body:
        'Mình vừa bò qua Cửa Xả Cống. Bóng tối ở đây nặng nề quá, nhưng ánh đèn pin nâng cấp vẫn xé được màn sương. Cẩn thận: bên cạnh các Trạm Phát Điện, hệ thống cống này còn nối thông với đường ống hơi từ bệnh viện cũ phía trên!',
    },
    {
      id: 'c4-l35-n2',
      title: 'Báo Cáo Hầm Thông Gió',
      author: 'Đội Khảo Sát Địa Chất',
      body:
        'Luồng khí lạnh dưới hầm mỏ không xuất phát từ lòng đất — nó bị hút ngược xuống từ một kiến trúc gỗ cổ đại nằm sâu trong khu rừng phía trên đỉnh đồi.',
    },
  ],
  36: [
    {
      id: 'c4-l36-n1',
      title: 'Bản Ghi Chép Của Minh',
      author: 'Minh',
      body:
        'Cả nhóm làm tốt lắm! Nhớ kiểm tra kỹ số thứ tự #1, #2, #3 trên thân máy phát điện trước khi gạt cần để khỏi tốn thời gian vòng lại. Đừng bao giờ để pin dưới 25% khi đang đi trong cống ngầm tối mịt này!',
    },
    {
      id: 'c4-l36-n2',
      title: 'Tờ Cảnh Báo Cũ Ở Trạm Sửa Chữa Mỏ',
      author: 'Kỹ sư Trần Quang',
      body:
        'Nếu ánh đèn đỏ của nó lóe lên ngay phía trước, đèn trần chỗ bạn đứng sẽ lập tức tắt lịm. Chiếu thẳng đèn pin vào mũ bảo hộ của nó đủ lâu vẫn có thể làm nó chựng lại tạm thời để cả nhóm chạy thoát!',
    },
  ],
  37: [
    {
      id: 'c4-l37-n1',
      title: 'Nhật Ký Đường Ray Mỏ B2',
      author: 'Công nhân Ca Đêm',
      body:
        'Đêm nay tôi nghe thấy HAI âm thanh khác nhau trong đường hầm hẹp: một là tiếng xà beng kéo lê nặng trịch, hai là tiếng ngoẹo cổ khụt khịt quen thuộc từ nhánh cống nối sang Bệnh Viện Ngầm... Chúng đang tiến lại gần khu vực Cổng Sắt Thủy Lực!',
    },
    {
      id: 'c4-l37-n2',
      title: 'Ghi Chú Của An',
      author: 'An',
      body:
        'Không ổn rồi — nhánh cống phía cuối hầm mỏ nối thông trực tiếp với tầng B3 bệnh viện! Có nghĩa là ở tầng cuối trước Cổng Sắt Thủy Lực, chúng ta có thể phải đối mặt với CẢ HAI thực thể cùng lúc!',
    },
  ],
  38: [
    {
      id: 'c4-l38-n1',
      title: 'Trang Nhật Ký Của Nam (#12)',
      author: 'Nam',
      body:
        'Mình đã chạm tới khu trục Cổng Sắt Thủy Lực! Chỉ cần kích hoạt đủ các trạm phát điện và mở khóa an ninh là lên được mặt đất tới khu Rừng Sương Mù. Nhưng tiếng cào sắt và tiếng thở rít từ đường cống phụ đang áp sát dữ dội lắm...',
    },
    {
      id: 'c4-l38-n2',
      title: 'Biên Bản Niêm Phong Cống Cũ',
      author: 'Ban An Toàn Thung Lũng',
      body:
        'Cửa ngăn giữa Tầng Hầm Bệnh Viện 1994 và Hầm Mỏ Số 4 đã bị gỉ sét sập xuống. Không còn rào chắn nào ngăn các dị thể giữa hai tầng hầm gặp nhau ở khu vực Cổng Sắt Thủy Lực.',
    },
  ],
  39: [
    {
      id: 'c4-l39-n1',
      title: 'Lời Cảnh Báo Khẩn Của Khoa',
      author: 'Khoa',
      body:
        'Màn 40 ngay phía trước là cửa ải sinh tử! Chuẩn bị tối đa Pin Dự Phòng và Nước Tăng Lực tại trạm nghỉ: trong đường hầm hẹp đó có CẢ Bóng Đêm Hầm Mỏ LẪN Kẻ Mù Băng Gạc! Đi chung đội hình để tránh Bóng Đêm nổi điên, nhưng di chuyển thật khéo để không đánh động Kẻ Mù!',
    },
    {
      id: 'c4-l39-n2',
      title: 'Mảnh Bản Đồ Rách Của Nam',
      author: 'Nam',
      body:
        'Lên khỏi Cổng Sắt Thủy Lực là Chương 5 — Căn Nhà Cổ giữa Rừng Sương Mù. Mọi câu trả lời về lời nguyền 12 năm đều nằm ở đó. Gặp lại cả nhóm trên mặt đất!',
    },
  ],
  40: [
    {
      id: 'c4-l40-n1',
      title: 'CẢNH BÁO TỬ THẦN: SONG QUÁI HẦM MỎ',
      author: 'Minh, Linh, Khoa & An',
      body:
        'MÀN 40 — CẢ HAI THỰC THỂ ĐANG SĂN MỒI CÙNG LÚC! Bóng Đêm Hầm Mỏ (đèn đỏ, tắt đèn xung quanh, nổi điên khi bạn đi lẻ) VÀ Kẻ Mù Băng Gạc (miễn nhiễm đèn pin, thính âm thanh cực độ) đều đang rình trong hầm hẹp! Bám sát nhau, bật tuần tự 4 Trạm Phát Điện và thoát lên Cổng Sắt Thủy Lực!',
    },
    {
      id: 'c4-l40-n2',
      title: 'Tờ Giấy Của Nam Kẹp Trên Cổng Sắt Thủy Lực',
      author: 'Nam',
      body:
        'Mình đã đẩy được chốt phụ lên mặt đất rồi! Trên này sương trắng bao phủ cả một khu rừng chết và ngôi Nhà Cổ khổng lồ! Phá khóa Cổng Sắt Thủy Lực đi — chỉ còn một chương cuối cùng nữa thôi!',
    },
  ],
};

// Handcrafted serialized lore for Chapter 5 (Levels 41-50): Nhà Cổ & Rừng Sương Mù + Màn 50 "Đêm Tận"
const CHAPTER_5_NOTES = {
  41: [
    {
      id: 'c5-l41-n1',
      title: 'Gia Phả Bị Đốt Cháy — Gian Chính Nhà Cổ',
      author: 'Hương ước Làng Sương Cũ',
      body:
        'Hơn một thế kỷ trước, ngôi Nhà Cổ nhiều gian giữa Rừng Sương Mù là nơi diễn ra nghi lễ phong ấn Thực Thể Rừng Sương. Bốn Cổ Vật mang bốn ấn ký (Con Mắt, Chữ Thập, Trăng Khuyết, Tam Giác) đã bị tháo rời khỏi Bệ Thờ Đá khiến màn sương tràn xuống cả hầm mỏ, chung cư, bệnh viện và ngôi trường.',
    },
    {
      id: 'c5-l41-n2',
      title: 'Cảnh Báo Khẩn Của Nam (#13)',
      author: 'Nam',
      body:
        'Mình đang bị kẹt gần khu Bệ Thờ Cổ trong ngôi Nhà Cổ này! Thứ canh giữ khu rừng là THỰC THỂ RỪNG SƯƠNG: nó lơ lửng cách mặt đất 30 phân, mang ấn ký đỏ thẫm trước ngực, DỊCH CHUYỂN TỨC THỜI KHI BẠN KHÔNG NHÌN VÀO NÓ và LÀM NHIỄU LOẠN ĐÈN PIN KHI LẠI GẦN! Hãy gom các Mảnh Cổ Vật phát sáng mờ và đặt đúng ký hiệu lên Bệ Thờ!',
    },
  ],
  42: [
    {
      id: 'c5-l42-n1',
      title: 'Bia Đá Rêu Phong — Sân Rừng Sương Mù',
      author: 'Ký ức Cổ Xưa',
      body:
        'Thực Thể Rừng Sương không bước trên đất trần. Đừng bao giờ quay lưng quá lâu trong bóng sương: mỗi khi rời khỏi tầm mắt, nó sẽ tan thành khói đen và xuất hiện ngay sau lưng bạn chỉ trong chớp mắt.',
    },
    {
      id: 'c5-l42-n2',
      title: 'Ghi Chép Của Linh Về Bệ Thờ Cổ Vật',
      author: 'Linh',
      body:
        'Các Mảnh Cổ Vật phát ra ánh sáng yếu ớt giữa những gốc cây khô và gian nhà gỗ mục. Nhặt chúng lên rồi mang về Bệ Thờ Đá — nhớ đặt ĐÚNG KÝ HIỆU chạm khắc trên bệ thờ (Con Mắt, Chữ Thập, Trăng Khuyết, Tam Giác), đặt sai sẽ đánh động Thực Thể ngay!',
    },
  ],
  43: [
    {
      id: 'c5-l43-n1',
      title: 'Nhật Ký Chủ Nhà Cổ (Trang 14)',
      author: 'Cụ Phán — Chủ Nhà Cổ',
      body:
        'Đêm nào đèn pin và đèn lồng giấy cũng chập chờn tắt mở hỗn loạn mỗi khi Thực Thể lướt qua hiên gỗ. Sương mù ngoài sân rừng dường như biết thở — nó che giấu mọi lối mòn dẫn ra Cánh Cổng Chính.',
    },
    {
      id: 'c5-l43-n2',
      title: 'Ghi Chú Của Khoa Về Hiện Tượng Nhiễu Đèn',
      author: 'Khoa',
      body:
        'Khi Thực Thể Rừng Sương tiến vào phạm vi 11 mét, từ trường của nó làm đèn pin nhấp nháy tắt mở liên tục! Đừng hoảng loạn tưởng hết pin — hãy kiểm tra thanh pin góc màn hình và lập tức quay mặt giữ tầm nhìn hoặc chạy sang gian khác!',
    },
  ],
  44: [
    {
      id: 'c5-l44-n1',
      title: 'Mảnh Thư Của Nam Giấu Trong Bếp Củi Cổ',
      author: 'Nam',
      body:
        'Mình nhìn thấy ánh đèn pin của bốn cậu qua khe cửa gỗ rồi! Thực Thể đang khóa chặt Cánh Cổng Chính Thoát Khỏi Rừng Sương bằng bốn lớp ấn ký. Mỗi lần các cậu giải một Bệ Thờ Cổ Vật, lớp sương quanh mình lại mỏng đi rõ rệt!',
    },
    {
      id: 'c5-l44-n2',
      title: 'Sổ Ghi Chép Thư Phòng Mục',
      author: 'Học giả Vô Danh',
      body:
        'Trường Học, Bệnh Viện Ngầm, Chung Cư Hoang, Hầm Mỏ — tất cả chỉ là những nhánh rễ hút bóng tối về cho ngôi Nhà Cổ này. Phá vỡ phong ấn tại đây, toàn bộ vòng lặp sương mù 12 năm sẽ sụp đổ vĩnh viễn.',
    },
  ],
  45: [
    {
      id: 'c5-l45-n1',
      title: 'Cảnh Báo Từ Phòng Gương Cũ',
      author: 'An',
      body:
        'Từ khu vực này trở đi, Bệ Thờ Cổ Vật đòi hỏi đủ CẢ 4 MẢNH CỔ VẬT! Hãy chia nhau lục soát kỹ cả các gian Nhà Cổ lẫn những khoảng trống Rừng Sương Mù, dùng Ping [G] đánh dấu ngay khi thấy ánh sáng mờ của cổ vật!',
    },
    {
      id: 'c5-l45-n2',
      title: 'Dòng Khắc Trên Cột Gỗ Gian Chính',
      author: 'Không rõ',
      body:
        'KHI NỬA PHONG ẤN CUỐI CÙNG BỊ PHÁ VỠ, BẦU TRỜI SẼ NHUỘM MÁU ĐỎ — ĐÊM TẬN SẼ GỌI BÓNG ĐEN TRỞ LẠI.',
    },
  ],
  46: [
    {
      id: 'c5-l46-n1',
      title: 'Trang Nhật Ký Của Nam (#14)',
      author: 'Nam',
      body:
        'Mình cảm nhận được sức mạnh của nó đang suy yếu dần nhưng cũng trở nên điên cuồng hơn. Nó dịch chuyển giữa các thân cây khô nhanh khủng khiếp. Đừng để bất kỳ ai bị gục lẻ ở ngoài sân rừng nhé!',
    },
    {
      id: 'c5-l46-n2',
      title: 'Lời Động Viên Của Minh',
      author: 'Minh',
      body:
        'Chúng ta đã vượt qua 45 màn kinh hoàng cùng nhau từ cổng trường học bỏ hoang cho tới tận rừng sương mù này. Chỉ còn vài bước nữa là đưa Nam về nhà — giữ vững tinh thần!',
    },
  ],
  47: [
    {
      id: 'c5-l47-n1',
      title: 'Tờ Sắc Phong Rách Tại Phòng Thờ Cổ',
      author: 'Trưởng Làng Cổ',
      body:
        'Ấn ký đỏ trên ngực Thực Thể sẽ sáng rực khi nó chuẩn bị dịch chuyển. Nếu nghe tiếng khói đen xé gió "vút" ngay sau lưng, lập tức bứt tốc đổi hướng trước khi bàn tay sương chạm tới!',
    },
    {
      id: 'c5-l47-n2',
      title: 'Ghi Chép Của Linh',
      author: 'Linh',
      body:
        'Mình thấy bóng dáng Cánh Cổng Chính bằng gỗ lim khổng lồ phía cuối khu rừng rồi! Phía sau cánh cổng là con đường nhựa dẫn ra khỏi thung lũng và ánh bình minh đầu tiên!',
    },
  ],
  48: [
    {
      id: 'c5-l48-n1',
      title: 'Trang Nhật Ký Của Nam (#15)',
      author: 'Nam',
      body:
        'Chỉ còn hai tầng phong ấn nữa thôi! Sương mù xung quanh đang bắt đầu ngả sang sắc đỏ thẫm đáng sợ. Mình nghe thấy cả tiếng bước chân nặng trịch của Bóng Đen Hành Lang từ Chương 1 đang trỗi dậy trở lại!',
    },
    {
      id: 'c5-l48-n2',
      title: 'Bản Ghi Chiến Thuật Của Khoa',
      author: 'Khoa',
      body:
        'Hãy dồn toàn bộ Xu Sinh Tồn ở hai trạm nghỉ cuối để nâng tối đa Đèn Pin, Thể Lực và mua đầy Pin Dự Phòng + Nước Tăng Lực! Màn 50 chắc chắn là trận chiến sinh tử khốc liệt nhất chiến dịch!',
    },
  ],
  49: [
    {
      id: 'c5-l49-n1',
      title: 'Lời Tiên Tri Về Đêm Tận',
      author: 'Bia Đá Cổ',
      body:
        'Tại Màn 50 — ĐÊM TẬN: Ngay khi nhóm bạn phá giải được một nửa phong ấn, màn sương sẽ hóa ĐỎ MÁU, Thực Thể Rừng Sương sẽ triệu hồi BÓNG ĐEN HÀNH LANG cùng hợp lực săn đuổi không ngừng nghỉ cho tới khi Cánh Cổng Chính mở toang!',
    },
    {
      id: 'c5-l49-n2',
      title: 'Lời Hứa Của Năm Người Bạn',
      author: 'Minh, Linh, Khoa, An & Nam',
      body:
        'Một màn cuối cùng duy nhất. Dù Đêm Tận có nhuộm đỏ cả khu rừng, chúng ta sẽ cùng nhau mở Cánh Cổng Chính và bước ra khỏi Silent Mist!',
    },
  ],
  50: [
    {
      id: 'c5-l50-n1',
      title: 'MÀN 50 — ĐÊM TẬN: BỨC THƯ CUỐI CỦA NAM',
      author: 'Nam',
      body:
        'CÁC CẬU TỚI ĐƯỢC ĐÂY RỒI! Mình đang ở ngay phía sau Cánh Cổng Chính Thoát Khỏi Rừng Sương! Hãy hoàn thành Bệ Thờ Cổ Vật và tất cả các ổ khóa cuối cùng! CẨN THẬN: khi hoàn thành một nửa tiến độ, ĐÊM TẬN sẽ giáng xuống nhuộm đỏ bầu trời và triệu hồi thêm BÓNG ĐEN HÀNH LANG!',
    },
    {
      id: 'c5-l50-n2',
      title: 'Lời Thề Cuối Cùng — Không Ai Bị Bỏ Lại',
      author: 'Minh, Linh, Khoa & An',
      body:
        'Tất cả cho giây phút này! Vượt qua Thực Thể Rừng Sương và Bóng Đen Hành Lang trong Đêm Tận, mở Cánh Cổng Chính Thoát Khỏi Rừng Sương, giải cứu Nam và kết thúc cơn ác mộng 50 màn mãi mãi!',
    },
  ],
};

/**
 * Returns an array of Vietnamese horror lore notes for a given level (1..50).
 * Shape: [{ id, title, body, author }]
 */
export function getNotesForLevel(level) {
  const lvl = Math.max(1, Math.min(MAX_LEVELS, Math.floor(level) || 1));
  if (lvl <= 10 && CHAPTER_1_NOTES[lvl]) {
    return CHAPTER_1_NOTES[lvl].map((n) => ({ ...n }));
  }
  if (lvl >= 11 && lvl <= 20 && CHAPTER_2_NOTES[lvl]) {
    return CHAPTER_2_NOTES[lvl].map((n) => ({ ...n }));
  }
  if (lvl >= 21 && lvl <= 30 && CHAPTER_3_NOTES[lvl]) {
    return CHAPTER_3_NOTES[lvl].map((n) => ({ ...n }));
  }
  if (lvl >= 31 && lvl <= 40 && CHAPTER_4_NOTES[lvl]) {
    return CHAPTER_4_NOTES[lvl].map((n) => ({ ...n }));
  }
  if (lvl >= 41 && lvl <= 50 && CHAPTER_5_NOTES[lvl]) {
    return CHAPTER_5_NOTES[lvl].map((n) => ({ ...n }));
  }
  return CHAPTER_1_NOTES[1].map((n) => ({ ...n }));
}

/**
 * Returns Vietnamese chapter/level intro metadata.
 * Shape: { title, subtitle, objectiveSummary }
 */
export function getChapterIntro(level) {
  const cfg = getLevelConfig(level);
  const ch = cfg.chapterInfo;

  // Màn 50 Climax: ĐÊM TẬN
  if (cfg.isFinalNight || cfg.level === 50) {
    return {
      title: 'Chương 5 — Màn 50: ĐÊM TẬN',
      subtitle:
        'CAO TRÀO CUỐI CÙNG • Phá giải 50% phong ấn sẽ kích hoạt Đêm Tận nhuộm đỏ màn sương & triệu hồi cả Bóng Đen Hành Lang!',
      objectiveSummary:
        'Thu thập Cổ Vật đặt lên Bệ Thờ Cổ và giải toàn bộ 4 phong ấn để mở Cánh Cổng Chính Thoát Khỏi Rừng Sương, giải cứu Nam và kết thúc chiến dịch!',
    };
  }

  // Màn 40 Climax: Song Quái Hầm Mỏ
  if (cfg.hasDualMineBlind) {
    return {
      title: `${ch.name} — Màn ${cfg.level}: Song Quái Hầm Mỏ`,
      subtitle:
        'CẢNH BÁO TỬ THẦN: Cả Bóng Đêm Hầm Mỏ LẪN Kẻ Mù Băng Gạc cùng săn đuổi trong đường hầm hẹp!',
      objectiveSummary: `Bám sát đồng đội (đừng đi lẻ!), kích hoạt tuần tự các Trạm Phát Điện Dự Phòng và giải đủ ${cfg.puzzleCount} cơ chế để mở ${ch.exitName}!`,
    };
  }

  // Màn 20 Climax: Báo Động Bệnh Viện
  if (cfg.hasHospitalAlarm) {
    return {
      title: `${ch.name} — Màn ${cfg.level}: Báo Động Bệnh Viện`,
      subtitle:
        'CẢNH BÁO ĐỎ: Còi báo động bệnh viện hú vang & đèn đỏ chớp liên hồi! Kẻ Mù Băng Gạc đang lao tới cực kỳ điên cuồng!',
      objectiveSummary: `Nhanh chóng hoàn thành ${cfg.puzzleCount} cơ chế khóa (van hơi nước, bảng công tắc màu...) để mở ${ch.exitName}. Kẻ Mù KHÔNG sợ đèn pin — hãy giữ im lặng khi nó lại gần!`,
    };
  }

  // Màn 30 Climax: Hành Lang Tắt Đèn Dần
  if (cfg.hasTrailingBlackout) {
    return {
      title: `${ch.name} — Màn ${cfg.level}: Hành Lang Tắt Đèn`,
      subtitle:
        'CẢNH BÁO: Đèn hành lang đang nổ tắt vĩnh viễn sau lưng bạn! Kẻ Giả Dạng truy đuổi ở tốc độ tối đa!',
      objectiveSummary: `Giải nhanh ${cfg.puzzleCount} cơ chế khóa để mở ${ch.exitName}. Luôn xác nhận đồng đội bằng Ping [G] — Kẻ Giả Dạng KHÔNG có đèn pin và KHÔNG bao giờ có biểu tượng Ping [G]!`,
    };
  }

  // Màn 10 Climax: Mất Điện Toàn Khu
  if (cfg.isBlackout) {
    return {
      title: `${ch.name} — Màn ${cfg.level}: Mất Điện Toàn Khu`,
      subtitle: `CẢNH BÁO: Toàn bộ đèn khu vực đã tắt hoàn toàn! ${ch.monsterName} đang săn mồi cực kỳ hung hãn.`,
      objectiveSummary: `Giải đủ ${cfg.puzzleCount} cơ chế an ninh trong bóng tối để mở ${ch.exitName}. Tiết kiệm pin đèn pin, ẩn nấp trong tủ sắt và hỗ trợ đồng đội!`,
    };
  }

  // Chapter 2 standard stages (Màn 11-19)
  if (cfg.chapter === 2) {
    const ch2Flavor = [
      'Bước xuống khu bệnh viện ngầm bị phong tỏa từ thập niên 90 — mùi ẩm mốc và hơi nước ngập tràn.',
      'Tiếng van hơi nước xì vang vọng dưới ánh đèn huỳnh quang xanh vàng yếu ớt.',
      'Những bảng trắng 1994 ẩn giấu sơ đồ công tắc màu mở khóa cửa thoát.',
      'Kẻ Mù Băng Gạc lắng nghe mọi tiếng động — hãy di chuyển chậm rãi và đứng yên khi nó đi ngang.',
      'Nửa chặng đường tầng hầm bệnh viện — dấu vết của Nam dẫn sâu qua khu Nhà Xác B2.',
      'Đừng gạt sai công tắc màu hay chạy nước rút gần hành lang chính!',
      'Sương mù tầng hầm dày đặc hơn, mỗi tiếng mở cửa vang xa hơn hai mươi mét.',
      'Còi báo động bệnh viện rục rịch kêu rè — nguồn điện thang máy đã ở rất gần.',
      'Chỉ còn một tầng nữa tới trục Thang Máy Thoát Lên Mặt Đất — chuẩn bị tinh thần cho báo động đỏ!',
    ];
    return {
      title: `${ch.name} — Màn ${cfg.level}`,
      subtitle: ch2Flavor[(cfg.stageInChapter - 1) % ch2Flavor.length] || ch.subtitle,
      objectiveSummary: `Giải đủ ${cfg.puzzleCount} cơ chế (khóa van hơi, bảng công tắc màu...) để mở ${ch.exitName}. LƯU Ý: ${ch.monsterName} HOÀN TOÀN MÙ (đèn pin không làm choáng được) — đứng yên và tắt đèn để tránh bị nghe thấy!`,
    };
  }

  // Chapter 3 standard stages (Màn 21-29)
  if (cfg.chapter === 3) {
    const ch3Flavor = [
      'Khu chung cư hoang chìm trong sương trắng — những cánh cửa phòng 201–308 khép hờ đáng ngờ.',
      'Có tiếng bước chân và giọng gọi quen thuộc từ cuối hành lang... nhưng không có dấu Ping [G]!',
      'Kẻ Giả Dạng biết tự mở cửa gỗ và bắt chước đồng đội trong bóng tối.',
      'Quan sát kỹ người tiến lại gần: không có đèn pin, không có tên và cánh tay co giật vặn xoắn!',
      'Nửa chặng đường chung cư hoang — dấu chân của Nam dẫn sâu về phía hành lang sau.',
      'Dùng phím [G] thường xuyên để xác nhận vị trí đồng đội thật sự.',
      'Ánh đèn vàng cũ chập chờn mạnh hơn, tiếng cửa gỗ mở vang lên ngay hành lang bên cạnh.',
      'Lối hầm ngầm sang Chương 4 đã gần kề — giữ vững đội hình và tiết kiệm thể lực!',
      'Dây điện hành lang đang quá tải sắp nổ tung từng bóng một — sẵn sàng cho màn rượt đuổi cuối chương!',
    ];
    return {
      title: `${ch.name} — Màn ${cfg.level}`,
      subtitle: ch3Flavor[(cfg.stageInChapter - 1) % ch3Flavor.length] || ch.subtitle,
      objectiveSummary: `Giải đủ ${cfg.puzzleCount} cơ chế để mở ${ch.exitName}. CẢNH BÁO: ${ch.monsterName} biết mở cửa, giả bước chân & giọng gọi nhưng KHÔNG cầm đèn pin và KHÔNG BAO GIỜ có biểu tượng Ping [G]!`,
    };
  }

  // Chapter 4 standard stages (Màn 31-39)
  if (cfg.chapter === 4) {
    const ch4Flavor = [
      'Đường hầm mỏ ẩm ướt với tầm nhìn cực thấp và tiếng nước nhỏ giọt vang vọng.',
      'Ánh đèn mũ đỏ nhấp nháy trong bóng tối — đèn trần xung quanh đột ngột tắt ngụm!',
      'Kích hoạt các Trạm Phát Điện Dự Phòng theo đúng thứ tự #1 → #2 → #3 để cấp nguồn cửa thoát.',
      'Tuyệt đối KHÔNG đi lẻ một mình — Bóng Đêm Hầm Mỏ sẽ nổi điên lao cực nhanh khi săn kẻ đơn độc!',
      'Nửa chặng đường hầm mỏ & cống ngầm — tiếng thanh sắt cào nền đá vang vọng gần hơn.',
      'Đi theo cặp bảo vệ nhau mỗi khi khởi động máy phát điện diesel.',
      'Nhánh cống phụ nối sang tầng hầm bệnh viện cũ đã sập rào ngăn...',
      'Cổng Sắt Thủy Lực lên mặt đất đã ở phía cuối đường hầm — chuẩn bị pin và thể lực!',
      'Cảnh báo: phía trước nghe rõ cả tiếng cào sắt lẫn tiếng thở rít của Kẻ Mù!',
    ];
    return {
      title: `${ch.name} — Màn ${cfg.level}`,
      subtitle: ch4Flavor[(cfg.stageInChapter - 1) % ch4Flavor.length] || ch.subtitle,
      objectiveSummary: `Kích hoạt tuần tự Trạm Phát Điện Dự Phòng & giải đủ ${cfg.puzzleCount} cơ chế để mở ${ch.exitName}. CẢNH BÁO: ĐỪNG ĐI LẺ — ${ch.monsterName} tắt đèn xung quanh và nổi điên khi bắt gặp mục tiêu đơn độc!`,
    };
  }

  // Chapter 5 standard stages (Màn 41-49)
  if (cfg.chapter === 5) {
    const ch5Flavor = [
      'Căn nhà cổ nhiều gian ẩn hiện giữa rừng cây khô và màn sương dày đặc.',
      'Thu thập các Mảnh Cổ Vật phát sáng mờ và đặt đúng ký hiệu lên Bệ Thờ Đá.',
      'Thực Thể Rừng Sương lơ lửng trong không trung và dịch chuyển tức thời khi rời khỏi tầm nhìn!',
      'Khi đèn pin bỗng chập chờn nhiễu loạn — Thực Thể Rừng Sương đang ở ngay sát cạnh bạn!',
      'Bệ Thờ Cổ Vật ở khu vực sâu đòi hỏi đủ cả 4 Mảnh Cổ Vật linh thiêng.',
      'Tiếng gọi của Nam ngày càng rõ hơn từ phía sau Cánh Cổng Chính.',
      'Màn sương cổ đang rung chuyển khi từng lớp phong ấn dần bị phá vỡ.',
      'Chuẩn bị đầy đủ Pin và Nước Tăng Lực — Đêm Tận đang cận kề!',
      'Chỉ còn một màn duy nhất trước Đêm Tận — sẵn sàng giải cứu Nam!',
    ];
    return {
      title: `${ch.name} — Màn ${cfg.level}`,
      subtitle: ch5Flavor[(cfg.stageInChapter - 1) % ch5Flavor.length] || ch.subtitle,
      objectiveSummary: `Tìm Mảnh Cổ Vật đặt lên Bệ Thờ Cổ và giải đủ ${cfg.puzzleCount} cơ chế để mở ${ch.exitName}. CẢNH BÁO: ${ch.monsterName} dịch chuyển khi khuất tầm nhìn và làm nhiễu đèn pin ở cự ly gần!`,
    };
  }

  // Chapter 1 standard stages (Màn 1-9)
  const stageFlavor = [
    'Khởi đầu cuộc tìm kiếm dấu vết của Nam trong hành lang im ắng.',
    'Sương mù dày hơn, những cánh cửa cũ kẽo kẹt phía sau lưng.',
    'Những ký hiệu phát quang chỉ hiện ra dưới ánh đèn pin.',
    'Hệ thống an ninh ngày càng phức tạp — hãy chia nhau tìm manh mối.',
    'Nửa chặng đường của chương — đừng chạy quá nhiều gây tiếng động.',
    'Dấu vết mới của Nam xuất hiện sâu trong khu vực bị phong tỏa.',
    'Bóng Đen tuần tra dày đặc hơn, hãy tận dụng tủ sắt dọc hành lang.',
    'Ánh đèn hành lang chập chờn báo hiệu lưới điện sắp quá tải.',
    'Chỉ còn một bước nữa tới khu vực cuối của chương — chuẩn bị kỹ pin dự phòng!',
  ];

  return {
    title: `${ch.name} — Màn ${cfg.level}`,
    subtitle: stageFlavor[(cfg.stageInChapter - 1) % stageFlavor.length] || ch.subtitle,
    objectiveSummary: `Tìm manh mối, giải đủ ${cfg.puzzleCount} cơ chế khóa để mở ${ch.exitName}. Chiếu đèn pin thẳng vào mặt ${ch.monsterName} trong 0,8 giây để làm choáng nó.`,
  };
}
