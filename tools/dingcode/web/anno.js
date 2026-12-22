
/* DingCode web layer (anno-v7 contract, file anno.js)（261008 批注持久化：重开后保留批注）
   v7.9.1 变更：①setMode(true) 开启时加载 localStorage 既有批注（原=清空）②setMode(false) 退出只退模式
   不删数据（原=removeItem 清空）③退出确认文案同步改④清除唯一入口=面板底栏「清空」（confirm 保护）。
   261019a 变更：桥 answer 增加 title=document.title（配合 App 侧 visibility 择优修复：桌面钉
   抓错同窗后台标签页的 bug——几何校验对同窗标签同分，谁先答谁赢；现 App 只从 visible 答案里挑）。
   前序 v7.7 历史（属性化标记）：①去顶部红条②批注 UI 挂
   data-annotation-ui+stopImmediatePropagation③钉子锚定 dx/dy 滚动跟随④字段信息签⑤面板收起保留。 */
(function(){
  'use strict';
  if (window.ANNO_V7) return;
  window.ANNO_V7 = true; /* v7.9.1（261008）：修复防重入锁——原只检查不赋值，二次注入=双实例同 id 打架 */
  if (new URLSearchParams(location.search).get('qa') === '1') return;
  var LS_KEY = 'anno-v7:' + location.pathname;
  var mode = false, annos = [], seq = 0, me = 'admin';
  /* @i18n-start */
  var STRINGS = {"unlock":{"zh":"开启 DingCode","en":"Enable DingCode","vi":"Bật DingCode"},"add":{"zh":"添加批注","en":"Add pin","vi":"Thêm ghim"},"edit":{"zh":"编辑批注","en":"Edit pin","vi":"Sửa ghim"},"save":{"zh":"保存","en":"Save","vi":"Lưu"},"cancel":{"zh":"取消","en":"Cancel","vi":"Hủy"},"clear":{"zh":"清空全部标记","en":"Clear all marks","vi":"Xóa toàn bộ đánh dấu"},"copy":{"zh":"复制 JSON 提示词","en":"Copy JSON prompt","vi":"Sao chép JSON prompt"},"discard":{"zh":"放弃并关闭（不保存）","en":"Discard & close (don't save)","vi":"Hủy bỏ & đóng (không lưu)"},"done":{"zh":"完成、保存并复制 (Esc)","en":"Done, save & copy (Esc)","vi":"Hoàn tất, lưu & sao chép (Esc)"},"run_cli":{"zh":"直接调用 AI CLI 执行修复","en":"Run AI CLI Auto-Fix Now","vi":"Chạy AI CLI sửa ngay"},"needComment":{"zh":"问题描述（含期望结果）必填","en":"A description is required","vi":"Cần mô tả vấn đề"},"confirmClear":{"zh":"确定清空本页全部批注？","en":"Clear every pin on this page?","vi":"Xóa mọi ghim trên trang này?"},"select":{"zh":"选择、移动、缩放 (Delete 删除)","en":"Select, move, resize (Delete to remove)","vi":"Chọn, di chuyển, đổi cỡ (Delete để xóa)"},"pin":{"zh":"定位钉 (轻点屏幕落钉)","en":"Pin (click screen to drop a pin)","vi":"Ghim (nhấp để đặt ghim)"},"arrow":{"zh":"箭头 (拖拽画箭头，轻点落钉)","en":"Arrow (drag to draw, click to drop pin)","vi":"Mũi tên (kéo để vẽ, nhấp để ghim)"},"box":{"zh":"矩形框 (拖拽画框，轻点落钉)","en":"Rectangle (drag to draw, click to drop pin)","vi":"Khung chữ nhật (kéo để vẽ, nhấp để ghim)"},"ellipse":{"zh":"椭圆 (拖拽画圆，轻点落钉)","en":"Ellipse (drag to draw, click to drop pin)","vi":"Hình bầu dục (kéo để vẽ, nhấp để ghim)"},"spot":{"zh":"聚光高亮 (拖拽框出重点区域)","en":"Spotlight (drag to highlight region)","vi":"Đèn chiếu (kéo để làm nổi bật vùng)"},"text":{"zh":"文字标注 (点击输入文本)","en":"Text label (click to type)","vi":"Chữ chú thích (nhấp để nhập)"},"undo":{"zh":"撤销上一笔 (⌘Z)","en":"Undo last mark (⌘Z)","vi":"Hoàn tác (⌘Z)"},"voice":{"zh":"按住说话","en":"Hold to speak","vi":"Giữ để nói"},"steps":{"zh":"逐步记录","en":"Record steps","vi":"Ghi các bước"},"export":{"zh":"导出清单","en":"Export checklist","vi":"Xuất danh sách"},"note":{"zh":"输入备注：回车确认，Esc 跳过","en":"Type note: Enter confirms, Esc skips","vi":"Nhập ghi chú: Enter xác nhận, Esc bỏ qua"},"text.placeholder":{"zh":"输入文字：回车确认，Esc 取消","en":"Type text: Enter confirms, Esc cancels","vi":"Nhập chữ: Enter xác nhận, Esc hủy"},"toolbar":{"zh":"DingCode  p 钉  g 步骤  按住 v 说话  Esc 完成","en":"DingCode  p pin  g steps  hold v to speak  Esc done","vi":"DingCode  p ghim  g các bước  giữ v để nói  Esc xong"},"color.red":{"zh":"红色","en":"Red","vi":"Đỏ"},"color.yellow":{"zh":"黄色","en":"Yellow","vi":"Vàng"},"color.cyan":{"zh":"青色","en":"Cyan","vi":"Xanh lơ"},"width.thin":{"zh":"细线 (2px)","en":"Thin stroke (2px)","vi":"Nét mảnh (2px)"},"width.medium":{"zh":"中线 (4px)","en":"Medium stroke (4px)","vi":"Nét vừa (4px)"},"width.thick":{"zh":"粗线 (6px)","en":"Thick stroke (6px)","vi":"Nét đậm (6px)"},"shot.off":{"zh":"本次不截图（点击开启附带截图）","en":"Screenshot OFF (click to include screenshot)","vi":"Tắt ảnh chụp (nhấp để đính kèm ảnh)"},"shot.on":{"zh":"本次附带截图（点击关闭）","en":"Screenshot ON (click to turn off)","vi":"Bật ảnh chụp (nhấp để tắt)"},"guides.on":{"zh":"XY 全屏辅助线：开（按 X 切换）","en":"XY Fullscreen Guides: ON (X)","vi":"Đường gióng XY toàn màn hình: Bật (X)"},"guides.off":{"zh":"XY 全屏辅助线：关（按 X 切换）","en":"XY Fullscreen Guides: OFF (X)","vi":"Đường gióng XY toàn màn hình: Tắt (X)"},"copied.toast":{"zh":"已复制到剪贴板","en":"Copied to clipboard","vi":"Đã sao chép vào bộ nhớ tạm"},"hint.select":{"zh":"选择：点已有标记拖动移动，Delete 删除，双击文字编辑","en":"Select: click mark to move/resize, Delete to remove, double-click text to edit","vi":"Chọn: nhấp để di chuyển/đổi cỡ, Delete để xóa, nhấp đúp chữ để sửa"},"hint.select.community":{"zh":"选择：点已有钉子拖动移动，Delete 删除","en":"Select: click pin to move, Delete to remove","vi":"Chọn: nhấp ghim để di chuyển, Delete để xóa"},"hint.pin":{"zh":"定位钉：轻点屏幕落钉并直接输入备注（B 缺陷 / C 改动 / Q 疑问，Esc 完成）","en":"Pin: click to drop pin & type note (B bug / C change / Q question, Esc done)","vi":"Ghim: nhấp để đặt ghim & nhập ghi chú (B lỗi / C sửa / Q hỏi, Esc xong)"},"hint.arrow":{"zh":"箭头：按住拖拽画箭头；轻点直接落钉并输入备注","en":"Arrow: drag to draw arrow; click to drop pin & type note","vi":"Mũi tên: kéo để vẽ; nhấp để đặt ghim & nhập ghi chú"},"hint.box":{"zh":"方框：按住拖拽画矩形；轻点直接落钉并输入备注","en":"Rectangle: drag to draw box; click to drop pin & type note","vi":"Khung: kéo để vẽ khung; nhấp để đặt ghim & nhập ghi chú"},"hint.ellipse":{"zh":"椭圆：按住拖拽画椭圆；轻点直接落钉并输入备注","en":"Ellipse: drag to draw oval; click to drop pin & type note","vi":"Bầu dục: kéo để vẽ; nhấp để đặt ghim & nhập ghi chú"},"hint.spot":{"zh":"聚光：按住拖拽框出高亮区；轻点直接落钉并输入备注","en":"Spotlight: drag to highlight area; click to drop pin & type note","vi":"Đèn chiếu: kéo để làm nổi vùng; nhấp để đặt ghim"},"hint.text":{"zh":"文字：点击画面直接输入文字，回车确认，Esc 取消","en":"Text: click screen to type label, Enter confirms, Esc cancels","vi":"Chữ: nhấp màn hình để nhập, Enter xác nhận, Esc hủy"},"menu.start":{"zh":"开始批注","en":"Start Annotating","vi":"Bắt đầu chú thích"},"menu.pass":{"zh":"交互穿透","en":"Click-Through Mode","vi":"Chế độ xuyên chuột"},"menu.record":{"zh":"版本记录与退档…","en":"History & Rollback…","vi":"Lịch sử & Khôi phục…"},"menu.shot.on":{"zh":"默认附带截图：开","en":"Default Screenshot: ON","vi":"Ảnh chụp mặc định: BẬT"},"menu.shot.off":{"zh":"默认附带截图：关","en":"Default Screenshot: OFF","vi":"Ảnh chụp mặc định: TẮT"},"menu.scope":{"zh":"检查本次改动","en":"Check Diff Scope","vi":"Kiểm tra phạm vi thay đổi"},"menu.verify":{"zh":"复核上一批","en":"Verify Last Batch","vi":"Kiểm tra đợt trước"},"menu.export":{"zh":"导出 GitHub Issue","en":"Export GitHub Issue","vi":"Xuất GitHub Issue"},"menu.auto.on":{"zh":"自动修复模式：开","en":"Auto-Fix Mode: ON","vi":"Tự sửa lỗi: BẬT"},"menu.auto.off":{"zh":"自动修复模式：关","en":"Auto-Fix Mode: OFF","vi":"Tự sửa lỗi: TẮT"},"menu.autofix.idle":{"zh":"自动修复：空闲","en":"Auto-Fix: Idle","vi":"Tự sửa: Đang chờ"},"menu.revert":{"zh":"撤回最近一轮","en":"Revert Last Round","vi":"Hoàn tác vòng gần nhất"},"menu.ax.ok":{"zh":"辅助功能：已允许（控件跟随）","en":"Accessibility: Granted","vi":"Trợ năng: Đã cấp phép"},"menu.ax.need":{"zh":"辅助功能：未允许（点击授权）","en":"Accessibility: Not Granted (Click)","vi":"Trợ năng: Chưa cấp phép (Nhấp)"},"menu.screen.ok":{"zh":"屏幕录制权限：正常","en":"Screen Recording: Granted","vi":"Ghi màn hình: Đã cấp phép"},"menu.screen.need":{"zh":"屏幕录制权限：未授权（OCR 与窗口标题需开启）","en":"Screen Recording: Needed for OCR & Titles","vi":"Ghi màn hình: Cần bật cho OCR & tiêu đề"},"menu.edition":{"zh":"版本","en":"Edition","vi":"Phiên bản"},"menu.license":{"zh":"许可证…","en":"License…","vi":"Giấy phép…"},"menu.buy_pro":{"zh":"升级到 Pro（买断）…","en":"Upgrade to Pro (Lifetime)…","vi":"Nâng cấp lên Pro (Trọn đời)…"},"menu.renew_pro":{"zh":"续费 / 升级终身 Pro…","en":"Upgrade to Lifetime Pro…","vi":"Nâng cấp Pro trọn đời…"},"menu.trial":{"zh":"免费领 30 天 Pro / Team 公测…","en":"Free 30-Day Pro / Team Beta…","vi":"Dùng thử Pro / Team 30 ngày miễn phí…"},"menu.update":{"zh":"检查更新…","en":"Check for Updates…","vi":"Kiểm tra cập nhật…"},"menu.feedback":{"zh":"反馈与建议…","en":"Send Feedback…","vi":"Gửi phản hồi…"},"menu.restore":{"zh":"恢复购买","en":"Restore Purchases","vi":"Khôi phục giao dịch"},"menu.lang":{"zh":"语言 / Language","en":"Language","vi":"Ngôn ngữ"},"menu.lang.auto":{"zh":"跟随系统 (Auto)","en":"Follow System (Auto)","vi":"Theo hệ thống (Auto)"},"menu.team.join":{"zh":"加入团队…","en":"Join Team…","vi":"Tham gia nhóm…"},"menu.team.connected":{"zh":"团队","en":"Team","vi":"Nhóm"},"menu.quit":{"zh":"退出","en":"Quit","vi":"Thoát"},"dlg.ok":{"zh":"好","en":"OK","vi":"OK"},"dlg.later":{"zh":"稍后","en":"Later","vi":"Để sau"},"dlg.download":{"zh":"前往下载","en":"Download","vi":"Tải xuống"},"dlg.activate":{"zh":"激活","en":"Activate","vi":"Kích hoạt"},"dlg.license.title":{"zh":"DingCode 许可证","en":"DingCode License","vi":"Giấy phép DingCode"},"dlg.license.prompt":{"zh":"粘贴收到的 DC2 授权密钥即可离线激活（可直接复制整段邮件）。","en":"Paste your signed DC2 license key to activate offline (full email text is fine).","vi":"Dán khóa DC2 để kích hoạt ngoại tuyến (có thể dán cả đoạn email)."},"dlg.license.clip":{"zh":"已自动识别剪贴板中的 DC2 密钥，点击「激活」即可完成。","en":"Detected a DC2 key in your clipboard. Click Activate to continue.","vi":"Đã tự động nhận diện khóa DC2 từ bộ nhớ tạm. Nhấp Kích hoạt để hoàn tất."},"dlg.license.get_pro":{"zh":"领 30 天公测 / 买 Pro","en":"30-Day Beta / Buy Pro","vi":"Dùng thử 30 ngày / Mua Pro"},"dlg.license.downloads":{"zh":"打开下载中心","en":"Download Center","vi":"Trung tâm tải xuống"},"dlg.license.ok":{"zh":"激活成功","en":"License Activated","vi":"Kích hoạt thành công"},"dlg.license.team_hint":{"zh":"Team 席位请运行：dingcode license activate","en":"Activate your team seat with: dingcode license activate","vi":"Kích hoạt suất nhóm bằng lệnh: dingcode license activate"},"dlg.license.bad":{"zh":"密钥无效","en":"Invalid License","vi":"Khóa không hợp lệ"},"dlg.license.bad_hint":{"zh":"请确认已完整复制 DC2. 开头的授权密钥。","en":"Please make sure you copied the full DC2. license key.","vi":"Vui lòng kiểm tra đã sao chép đủ khóa bắt đầu bằng DC2."},"dlg.update.fail":{"zh":"检查更新失败","en":"Update Check Failed","vi":"Kiểm tra cập nhật thất bại"},"dlg.update.new":{"zh":"发现新版本","en":"Update Available","vi":"Có phiên bản mới"},"dlg.update.latest":{"zh":"已是最新版本","en":"You're Up to Date","vi":"Bạn đang dùng bản mới nhất"},"dlg.update.copy_brew":{"zh":"复制 brew 命令","en":"Copy brew Command","vi":"Sao chép lệnh brew"},"dlg.update.copied_brew":{"zh":"已复制升级命令到剪贴板：","en":"Upgrade command copied to clipboard:","vi":"Đã sao chép lệnh cập nhật:"},"dlg.update.no_notes":{"zh":"暂无更新说明，点击「前往下载」查看完整发布记录。","en":"No release notes provided. Open the download page for full details.","vi":"Chưa có ghi chú phát hành. Mở trang tải xuống để xem chi tiết."},"dlg.update.notes_title":{"zh":"更新说明","en":"What's New","vi":"Điểm mới"},"dlg.verify.empty":{"zh":"没有可复核的批注","en":"No annotations to verify","vi":"Chưa có chú thích để kiểm tra"},"dlg.verify.empty_sub":{"zh":"先完成一次批注，再从菜单复核。","en":"Complete an annotation session first, then verify from the menu.","vi":"Hãy hoàn thành một đợt chú thích trước khi kiểm tra."},"dlg.export.empty":{"zh":"没有可导出的批注","en":"No annotations to export","vi":"Chưa có chú thích để xuất"},"dlg.export.copied":{"zh":"已复制到剪贴板（未发送到 GitHub）","en":"Copied to clipboard (not posted to GitHub)","vi":"Đã sao chép (chưa gửi lên GitHub)"},"dlg.export.created":{"zh":"已创建 GitHub Issue","en":"GitHub Issue Created","vi":"Đã tạo GitHub Issue"},"dlg.team.title":{"zh":"加入团队","en":"Join Team","vi":"Tham gia nhóm"},"dlg.team.local":{"zh":"当前模式：本地单机","en":"Current mode: Local","vi":"Chế độ hiện tại: Cục bộ"},"dlg.team.prompt":{"zh":"粘贴主负责人发送的 DCT1. 邀请码即可一键接入团队服务器。","en":"Paste the DCT1. invite code from your team owner to connect in one click.","vi":"Dán mã mời DCT1. từ trưởng nhóm để kết nối máy chủ nhóm."},"dlg.team.clip":{"zh":"已自动识别剪贴板中的 DCT1 邀请码，点击「连接团队」即可接入。","en":"Detected a DCT1 invite code in your clipboard. Click Connect to join.","vi":"Đã tự động nhận diện mã mời DCT1 trong bộ nhớ tạm. Nhấp Kết nối để tham gia."},"dlg.team.connect":{"zh":"连接团队","en":"Connect","vi":"Kết nối"},"dlg.team.disconnect":{"zh":"断开回本地","en":"Disconnect","vi":"Ngắt kết nối"},"dlg.team.ok":{"zh":"已接入团队","en":"Connected to Team","vi":"Đã kết nối nhóm"},"dlg.team.left":{"zh":"已断开团队连接，恢复本地模式。","en":"Disconnected from team. Back to local mode.","vi":"Đã ngắt kết nối nhóm, quay về chế độ cục bộ."},"dlg.team.bad":{"zh":"邀请码无效","en":"Invalid Invite Code","vi":"Mã mời không hợp lệ"},"dlg.team.bad_hint":{"zh":"请确认已完整复制主负责人生成的 DCT1. 邀请码。","en":"Please paste the full DCT1. invite code generated by your team owner.","vi":"Vui lòng dán đầy đủ mã mời bắt đầu bằng DCT1. từ trưởng nhóm."},"dlg.feedback.title":{"zh":"提交反馈与需求建议","en":"Send Feedback & Feature Request","vi":"Gửi phản hồi & đề xuất tính năng"},"dlg.feedback.prompt":{"zh":"零后台遥测：仅发送下方表单内容，绝不上传截图或源码。","en":"Zero telemetry: only the fields you submit below are sent — no screenshots or code.","vi":"Không thu thập dữ liệu nền: chỉ gửi nội dung bạn điền bên dưới."},"dlg.feedback.cat_feature":{"zh":"✨ 新功能需求","en":"✨ Feature Request","vi":"✨ Đề xuất tính năng"},"dlg.feedback.cat_bug":{"zh":"🐛 问题 / Bug","en":"🐛 Bug Report","vi":"🐛 Báo lỗi / Bug"},"dlg.feedback.cat_ux":{"zh":"🎨 体验优化","en":"🎨 UX / Polish","vi":"🎨 Cải thiện trải nghiệm"},"dlg.feedback.cat_team":{"zh":"👥 团队版 / 自托管","en":"👥 Team / Self-Host","vi":"👥 Bản nhóm / Tự host"},"dlg.feedback.title_ph":{"zh":"一句话标题（必填）","en":"Short summary (required)","vi":"Tiêu đề ngắn (bắt buộc)"},"dlg.feedback.detail_ph":{"zh":"详细描述使用场景、期望效果或复现步骤（选填）","en":"Details, scenario, or reproduction steps (optional)","vi":"Mô tả chi tiết hoặc các bước tái hiện (tùy chọn)"},"dlg.feedback.email_ph":{"zh":"联系邮箱（选填，仅用于回复处理进度）","en":"Email (optional — only if you want a reply)","vi":"Email liên hệ (tùy chọn)"},"dlg.feedback.submit":{"zh":"提交反馈","en":"Submit Feedback","vi":"Gửi phản hồi"},"dlg.feedback.web":{"zh":"网页表单","en":"Web Form","vi":"Mở biểu mẫu web"},"dlg.feedback.ok":{"zh":"反馈已提交","en":"Feedback Sent","vi":"Đã gửi phản hồi"},"dlg.feedback.fail":{"zh":"提交失败","en":"Failed to Send Feedback","vi":"Gửi phản hồi thất bại"},"dlg.feedback.empty":{"zh":"请至少填写一句话标题或详细描述。","en":"Please enter a summary or details before submitting.","vi":"Vui lòng nhập tiêu đề hoặc mô tả chi tiết."},"license.title":{"zh":"许可证","en":"License","vi":"Giấy phép"},"license.community":{"zh":"社区版","en":"Community","vi":"Cộng đồng"},"license.pro":{"zh":"专业版","en":"Pro","vi":"Chuyên nghiệp"},"license.team":{"zh":"团队版","en":"Team","vi":"Nhóm"},"license.install":{"zh":"安装许可证","en":"Install license","vi":"Cài giấy phép"},"license.invalid":{"zh":"许可证密钥无效","en":"Invalid license key","vi":"Khóa giấy phép không hợp lệ"},"license.expired":{"zh":"许可证已过期","en":"License expired","vi":"Giấy phép đã hết hạn"},"license.upgrade":{"zh":"升级到专业版","en":"Upgrade to Pro","vi":"Nâng cấp lên Pro"},"license.team_activation":{"zh":"需要团队席位激活","en":"Team seat activation required","vi":"Cần kích hoạt suất nhóm"}};
  function uiLang() {
    var value = (typeof window !== 'undefined' && (window.DINGCODE_LANG || window.DINGAI_LANG)) || '';
    try { value = value || localStorage.getItem('dingcode-lang') || localStorage.getItem('dingai-lang') || ''; } catch (e) {}
    if (!value && typeof navigator !== 'undefined') value = navigator.language || '';
    value = String(value || 'zh').toLowerCase().slice(0, 2);
    return (value === 'en' || value === 'vi') ? value : 'zh';
  }
  function t(key) {
    var row = STRINGS[key] || {};
    return row[uiLang()] || row.zh || key;
  }
  /* @i18n-end */
  function applyChrome() {
    var titles = { select: 'select', point: 'pin', arrow: 'arrow', box: 'box', ellipse: 'ellipse', spot: 'spot', text: 'text' };
    Object.keys(titles).forEach(function (tool) {
      var btn = document.querySelector('[data-tool="' + tool + '"]');
      if (btn) btn.title = t(titles[tool]);
    });
    var extra = { undo: 'undo', voice: 'voice', steps: 'steps', export: 'export' };
    Object.keys(extra).forEach(function (name) {
      var btn = document.querySelector('[data-' + name + ']') || document.querySelector('[data-voice]');
      if (name === 'undo') btn = document.querySelector('[data-undo]');
      if (name === 'voice') btn = document.querySelector('[data-voice]');
      if (name === 'steps') btn = document.querySelector('[data-steps]');
      if (name === 'export') btn = document.querySelector('[data-export]');
      if (btn) btn.title = t(extra[name]);
    });
    var copy = document.getElementById('av7copy'); if (copy) copy.textContent = t('copy');
    var clear = document.getElementById('av7clear'); if (clear) clear.textContent = t('clear');
    var save = document.getElementById('av7save'); if (save) save.textContent = t('save');
    var cancel = document.getElementById('av7cancel'); if (cancel) cancel.textContent = t('cancel');
    var unlock = document.getElementById('av7unlock');
    if (unlock) { unlock.title = t('unlock'); unlock.textContent = '✎ ' + t('unlock'); }
  }
  var oldBtn = document.getElementById('annotationLaunch');
  if (oldBtn) oldBtn.style.display = 'none';

  var css = document.createElement('style');
  css.textContent = [
    '#av7chip{position:fixed;top:10px;right:14px;z-index:99997;background:#101828;color:#fff;border:1px solid #3b4a63;border-radius:6px;padding:6px 14px;font-size:13px;cursor:pointer}',
    '#av7chip.on{background:#b91c1c;border-color:#b91c1c}',
    '#av7gx,#av7gy{display:none;position:fixed;z-index:99994;pointer-events:none;background:rgba(255,255,255,.75)}',
    '#av7gx{width:28px;height:1px;margin-left:-14px}#av7gy{width:1px;height:28px;margin-top:-14px}',
    '#av7bubble{display:none;position:fixed;z-index:99995;pointer-events:none;background:#1e293b;color:#e2e8f0;font:11px/1.5 monospace;padding:3px 7px;border-radius:4px;white-space:nowrap}',
    '.av7pin{position:absolute;z-index:99993;width:22px;height:22px;border-radius:50%;background:#dc2626;color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);font:bold 11px/18px sans-serif;text-align:center;cursor:pointer;padding:0}',
    '#av7panel{display:none;position:fixed;top:44px;right:14px;bottom:14px;width:380px;z-index:99996;background:#fff;border:1px solid #cbd5e1;border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.18);flex-direction:column;font-size:13px}',
    '#av7panel.on{display:flex}',
    '#av7panel .av7head{padding:10px 14px;border-bottom:1px solid #e2e8f0;font-weight:700}',
    '#av7head button{float:right;margin-left:8px;border-radius:5px;padding:3px 12px;font-size:12px;cursor:pointer;margin-top:-2px}',
    '#av7hide{background:#f1f5f9;border:1px solid #cbd5e1}',
    '#av7exit{background:#fff;color:#b91c1c;border:1px solid #fca5a5}',
    '#av7list{flex:1;overflow:auto;padding:8px 14px}',
    '.av7item{border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;margin-bottom:8px}',
    '.av7item small{color:#64748b}',
    '.av7item .av7ops{margin-top:6px}.av7item button{margin-right:6px;font-size:12px;cursor:pointer}',
    '#av7foot{display:flex;gap:10px;padding:10px 14px;border-top:1px solid #e2e8f0}',
    '#av7foot button{flex:1;padding:8px 0;cursor:pointer;font-size:13px}',
    '#av7copy{background:#2563eb;color:#fff;border:0;border-radius:6px}',
    '#av7clear{background:#fff;color:#b91c1c;border:1px solid #fca5a5;border-radius:6px}',
    '#av7modal{display:none;position:fixed;inset:0;z-index:99998;background:rgba(15,23,42,.45)}',
    '#av7modal.on{display:flex;align-items:center;justify-content:center}',
    '#av7card{background:#fff;border-radius:10px;width:520px;max-width:92vw;padding:18px 20px;font-size:13px}',
    '#av7card h3{margin:0 0 6px;font-size:15px}',
    '#av7ctx{color:#64748b;font-size:12px;margin-bottom:10px;word-break:break-all}',
    '#av7comment{width:100%;box-sizing:border-box;min-height:88px;border:1px solid #cbd5e1;border-radius:6px;padding:8px;font:13px/1.5 sans-serif}',
    '#av7acts{display:flex;gap:10px;justify-content:flex-end;margin-top:12px}',
    '#av7save{background:#2563eb;color:#fff;border:0;border-radius:6px;padding:7px 18px;cursor:pointer}',
    '#av7cancel{background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:7px 14px;cursor:pointer}',
    '#av7panel .av7tools-row{display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:8px 14px;border-bottom:1px solid #e2e8f0;background:#f8fafc}',
    '#av7panel .av7tools-row button{min-width:28px;height:28px;border:0;border-radius:6px;background:transparent;color:#475569;font-size:14px;cursor:pointer;padding:0 4px;display:inline-flex;align-items:center;justify-content:center}',
    '#av7panel .av7tools-row button.on{background:#1768e5;color:#fff}',
    '#av7panel .av7tools-row button.on .dot{border-color:#fff}',
    '#av7panel .av7tools-row .sep{width:1px;align-self:stretch;background:#dbe2ea;margin:2px 3px}',
    '#av7panel .dot{width:14px;height:14px;border-radius:50%;display:inline-block;border:2px solid #cbd5e1}',
    '#av7panel .wd{display:inline-block;background:#475569;border-radius:2px}',
    '#av7panel .as{display:inline-block}',
    '#av7tools button.on{background:#1768e5;color:#fff}',
    '#av7marks{position:absolute;left:0;top:0;pointer-events:none;z-index:99992}',
    '#av7marks svg{position:absolute;left:0;top:0;overflow:visible}',
    '.av7arrow{stroke-width:5.5;pointer-events:auto;cursor:pointer}',
    '.av7arrow:hover{stroke:#f59e0b}',
    '.av7shape{position:absolute;pointer-events:auto;cursor:pointer;border-radius:8px}.av7spot{position:absolute;border:2.5px solid #f59e0b;border-radius:10px;box-shadow:0 0 0 9999px rgba(3,7,18,.58), 0 0 26px 4px rgba(245,158,11,.35);pointer-events:auto;cursor:pointer}',
    '.av7text{position:absolute;z-index:99993;pointer-events:auto;cursor:move;background:rgba(15,23,42,.72);color:#fff;border-radius:4px;padding:2px 6px;font:13px/20px sans-serif;white-space:nowrap}',
    '.av7handle{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;background:#fff;border:1px solid #0f172a;z-index:99995;pointer-events:none}',
    '.av7sel{outline:1px dashed #fff;outline-offset:2px}',
    '.av7callout{position:absolute;box-sizing:border-box;background:rgba(15,23,42,.82);color:#e2e8f0;font:12px/20px sans-serif;border-radius:6px;padding:0 6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '#av7draw-preview{position:absolute;border:2px dashed #dc2626;pointer-events:none}',
    '#av7info{display:none;position:absolute;z-index:99994;background:#0f172a;color:#e2e8f0;font:12px/1.6 sans-serif;padding:8px 11px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;max-width:380px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, id, parent) { var e = document.createElement(tag); e.id = id; e.setAttribute('data-annotation-ui', 'true'); (parent || document.body).appendChild(e); return e; }
  var chip = el('button', 'av7chip'); chip.type = 'button'; chip.textContent = 'DingCode：关'; chip.style.display = 'none';
  var gx = el('div', 'av7gx'), gy = el('div', 'av7gy'), bubble = el('div', 'av7bubble'), info = el('div', 'av7info');
  var tools = null, panelToolsClick = null;
  var curTool = 'point';
  var selected = -1, dragSel = null;
  function buildTools(hostPanel) {
    var row = document.createElement('div');
    row.className = 'av7tools-row';
    var html = '<button type="button" data-tool="select" title="选择、移动、缩放">↖</button>'
      + '<button type="button" data-tool="point" class="on" title="点选批注">📍</button>';
    row.innerHTML = html;
    var head = hostPanel.querySelector('.av7head');
    head.insertAdjacentElement('afterend', row);
    return row;
  }
  panelToolsClick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.tool) {
      if (b.dataset.tool !== 'point' && b.dataset.tool !== 'select') return;
      curTool = b.dataset.tool;
      tools.querySelectorAll('button[data-tool]').forEach(function (x) { x.classList.toggle('on', x === b); });
      return;
    }
  };
  var panel = el('aside', 'av7panel');
  panel.innerHTML = '<div class="av7head">DingCode（页面）<button type="button" id="av7exit">退出批注</button><button type="button" id="av7hide">收起</button></div><div id="av7list"></div>'
    + '<div id="av7foot"><button type="button" id="av7copy">复制 JSON</button><button type="button" id="av7clear">清空</button></div>';
  tools = buildTools(panel);
  applyChrome();
  tools.addEventListener('click', panelToolsClick);
  var modal = el('div', 'av7modal');
  modal.innerHTML = '<div id="av7card"><h3 id="av7title">添加批注</h3><div id="av7ctx"></div>'
    + '<label>类型 <select id="av7type"><option value="bug">bug</option><option value="change">change</option><option value="question">question</option></select></label>'
    + '<label>问题描述（含期望结果）<textarea id="av7comment" placeholder="例：此列改为常驻左侧，并增加筛选条件"></textarea></label>'
    + '<div id="av7acts"><button type="button" id="av7cancel">取消</button><button type="button" id="av7save">保存位置批注</button></div></div>';

  var pending = null; // {key,target,geometry,anchor,field,value}
  function fmtXY(g) { return 'client(' + g.client.x + ',' + g.client.y + ') page(' + g.page.x + ',' + g.page.y + ')'; }
  function saveLocal() { try { localStorage.setItem(LS_KEY, JSON.stringify(annos)); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var anchorSeq = 0;
  function cssEscape(s) { return (window.CSS && CSS.escape) ? CSS.escape(s) : s; }
  function anchorElOf(key) {
    if (!key) return null;
    if (key.indexOf('sec:') === 0) {
      var k = key.slice(4), hits;
      try { hits = document.querySelectorAll('[data-annotation-key="' + cssEscape(k) + '"]'); } catch (e) { return null; }
      return hits.length === 1 ? hits[0] : null;
    }
    if (key.indexOf('id:') === 0) return document.getElementById(key.slice(3)) || null;
    if (key.indexOf('ding:') === 0) return document.querySelector('[data-dingcode-anchor="' + cssEscape(key.slice(5)) + '"]');
    return null;
  }
  function targetName(key) {
    var el = anchorElOf(key);
    if (!key) return '自由位置';
    if (key.indexOf('sec:') === 0) return el ? ('区块 ' + key.slice(4)) : ('区块 ' + key.slice(4) + '（未定位）');
    if (key.indexOf('id:') === 0) return el ? ('#' + key.slice(3) + ' ' + (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 24)) : key;
    if (key.indexOf('ding:') === 0) return el ? ('元素 ' + key.slice(5)) : ('元素 ' + key.slice(5) + '（未定位）');
    return '自由位置';
  }
  /* 没有 id 的节点也打上 data-dingcode-anchor,这样嵌套滚动容器里钉子跟的是元素而不是当时的 page 坐标。 */
  function keyOf(t) {
    if (!t || !t.closest) return null;
    var sec = t.closest('[data-annotation-key]');
    if (sec && sec.dataset.annotationKey) return 'sec:' + sec.dataset.annotationKey;
    if (t.id && t !== document.body && t !== document.documentElement) return 'id:' + t.id;
    if (t === document.body || t === document.documentElement) return null;
    if (!t.dataset.dingcodeAnchor) t.dataset.dingcodeAnchor = t.dataset.dingaiAnchor || ('d' + (++anchorSeq));
    return 'ding:' + t.dataset.dingcodeAnchor;
  }
  function anchorForPage(pageX, pageY, target) {
    var key = keyOf(target);
    if (!key) return null;
    var el = anchorElOf(key);
    if (!el || !el.getClientRects().length) return null;
    var r = el.getBoundingClientRect();
    return { key: key, dx: pageX - (window.scrollX + r.left), dy: pageY - (window.scrollY + r.top) };
  }
  function resolveAnchor(a) {
    if (!a) return null;
    var el = anchorElOf(a.key);
    if (!el || !el.getClientRects().length) return null;
    var r = el.getBoundingClientRect();
    return { x: window.scrollX + r.left + a.dx, y: window.scrollY + r.top + a.dy };
  }
  /* 点击位置字段信息：优先命中所点单元格的表头列名 */
  function fieldInfoOf(t) {
    var td = t.closest('td,th');
    if (!td) return { field: t.tagName.toLowerCase(), value: (t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
    var tbl = td.closest('table'), idx = td.cellIndex, name = '';
    if (tbl) {
      var head = tbl.querySelector('thead tr') || tbl.rows[0];
      var hcell = head ? head.cells[idx] : null;
      if (hcell) name = (hcell.textContent || '').replace(/\s+/g, ' ').trim();
    }
    return { field: name || ('第' + (idx + 1) + '列'), value: (td.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) };
  }
  /* @layout-start */
  function layoutCallouts(callouts, obstacles, bounds) {
    var dirs = [[1, 0, 0], [1, -1, 6], [0, -1, 6], [-1, -1, 6], [-1, 0, 6], [-1, 1, 6], [0, 1, 6], [1, 1, 6]];
    var dists = [18, 32, 48, 68, 96, 132, 176];
    var gap = 4;
    var placed = (obstacles || []).map(function (o) { return { x: o.x, y: o.y, w: o.w, h: o.h }; });
    function overlap(a, b) {
      var x1 = Math.max(a.x, b.x - gap), y1 = Math.max(a.y, b.y - gap);
      var x2 = Math.min(a.x + a.w, b.x + b.w + gap), y2 = Math.min(a.y + a.h, b.y + b.h + gap);
      return (x2 > x1 && y2 > y1) ? (x2 - x1) * (y2 - y1) : 0;
    }
    function pointDist(px, py, r) {
      var cx = Math.max(r.x, Math.min(px, r.x + r.w));
      var cy = Math.max(r.y, Math.min(py, r.y + r.h));
      return Math.hypot(px - cx, py - cy);
    }
    return (callouts || []).map(function (c, k) {
      var best = null;
      dirs.forEach(function (d) {
        dists.forEach(function (dist) {
          var len = Math.hypot(d[0], d[1]) || 1;
          var ox = d[0] / len * dist, oy = d[1] / len * dist;
          var x = c.ax + ox + (d[0] < 0 ? -c.w : (d[0] === 0 ? -c.w / 2 : 0));
          var y = c.ay + oy + (d[1] < 0 ? -c.h : (d[1] === 0 ? -c.h / 2 : 0));
          x = Math.max(bounds.x, Math.min(x, bounds.x + bounds.w - c.w));
          y = Math.max(bounds.y, Math.min(y, bounds.y + bounds.h - c.h));
          var rect = { x: x, y: y, w: c.w, h: c.h };
          var hit = 0;
          for (var i = 0; i < placed.length; i++) hit += overlap(rect, placed[i]);
          var cost = hit * 10000 + dist + d[2] + k * 0.01;
          if (!best || cost < best.cost) best = { cost: cost, x: x, y: y, leader: pointDist(c.ax, c.ay, rect) > 14 };
        });
      });
      placed.push({ x: best.x, y: best.y, w: c.w, h: c.h });
      return { id: c.id, x: best.x, y: best.y, w: c.w, h: c.h, leader: best.leader };
    });
  }
  /* @layout-end */
  function showInfo(at, field, value, extra) {
    info.innerHTML = '<b style="color:#93c5fd">' + esc(field) + '</b>：' + esc(value || '—')
      + (extra ? '<br><span style="color:#94a3b8">' + esc(extra) + '</span>' : '');
    info.style.display = 'block';
    var w = 300, h = 46;
    var obstacles = [];
    document.querySelectorAll('.av7pin').forEach(function (p) {
      obstacles.push({ x: p.offsetLeft, y: p.offsetTop, w: 22, h: 22 });
    });
    var placed = layoutCallouts(
      [{ id: 0, ax: at.page.x, ay: at.page.y, w: w, h: h }],
      obstacles,
      { x: window.scrollX + 8, y: window.scrollY + 8, w: Math.max(w, window.innerWidth - 16), h: Math.max(h, window.innerHeight - 16) }
    )[0];
    info.style.left = placed.x + 'px';
    info.style.top = placed.y + 'px';
  }
  function hideInfo() { info.style.display = 'none'; }

  var DEFAULT_HANDOFF_RULES = [
    '- Make the smallest change that fixes the pinned issue. Do not refactor or rewrite surrounding code.',
    '- Follow the project\'s ARCHITECTURE or conventions file before adding code.',
    '- Touch only code related to the pinned element.',
    '- Do not add dependencies or files unless you state why.',
    '- Explain the diff and how it was verified.'
  ].join('\n');
  function handoffRules() {
    if (window.DINGCODE_HANDOFF_RULES || window.DINGAI_HANDOFF_RULES) return String(window.DINGCODE_HANDOFF_RULES || window.DINGAI_HANDOFF_RULES).trim() || DEFAULT_HANDOFF_RULES;
    try {
      var saved = localStorage.getItem('dingcode-handoff-rules') || localStorage.getItem('dingai-handoff-rules');
      if (saved && saved.trim()) return saved.trim();
    } catch (e) {}
    return DEFAULT_HANDOFF_RULES;
  }
  function redactText(s) { return s == null ? '' : String(s); }
  function handoffPrompt(jsonText) {
    return handoffRules() + '\n\nApply the rules above to this DingCode note. The pinned element is the only scope.\n\n' + redactText(jsonText);
  }
  function exportV7() {
    return { page: location.pathname || 'page', version: 7.9, exportedAt: new Date().toISOString(), count: annos.length, annotations: annos, handoff_rules: handoffRules() };
  }
  window.ANNO_V7_EXPORT = exportV7;

  function renderMarks() {}


  /* 钉子渲染：锚定元素（点击点=元素内偏移 dx/dy）优先；元素失联才回退点击时页面坐标 */
  function renderCallouts(pinPos) {
    var old = document.getElementById('av7callouts');
    if (old) old.remove();
    if (!mode) return;
    var H = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    var bounds = { x: 0, y: 0, w: document.documentElement.scrollWidth, h: H };
    var obstacles = [];
    var specs = [];
    pinPos.forEach(function (p, i) {
      if (!p) return;
      obstacles.push({ x: p.x - 11, y: p.y - 11, w: 22, h: 22 });
      var a = annos[i];
      if (!a || !a.comment || (a.mark && a.mark.type === 'text')) return;
      var text = a.comment.length > 42 ? a.comment.slice(0, 42) + '…' : a.comment;
      specs.push({ id: i, ax: p.x, ay: p.y, w: Math.min(240, 18 + text.length * 7), h: 22, text: text });
    });
    var placed = layoutCallouts(specs, obstacles, bounds);
    var host = document.createElement('div');
    host.id = 'av7callouts';
    host.setAttribute('data-annotation-ui', 'true');
    host.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none;z-index:99994';
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', bounds.w); svg.setAttribute('height', bounds.h);
    svg.style.cssText = 'position:absolute;left:0;top:0;overflow:visible;pointer-events:none';
    host.appendChild(svg);
    placed.forEach(function (box, n) {
      if (box.leader) {
        var ln = document.createElementNS(NS, 'line');
        ln.setAttribute('x1', specs[n].ax); ln.setAttribute('y1', specs[n].ay);
        ln.setAttribute('x2', box.x); ln.setAttribute('y2', box.y + box.h / 2);
        ln.setAttribute('stroke', 'rgba(226,232,240,.9)'); ln.setAttribute('stroke-width', '1');
        svg.appendChild(ln);
      }
      var d = document.createElement('div');
      d.className = 'av7callout';
      d.textContent = specs[n].text;
      d.style.left = box.x + 'px'; d.style.top = box.y + 'px';
      d.style.width = specs[n].w + 'px'; d.style.height = specs[n].h + 'px';
      host.appendChild(d);
    });
    document.body.appendChild(host);
  }
  function render() {
    document.querySelectorAll('.av7pin').forEach(function (p) { p.remove(); });
    renderMarks();
    var seen = {};
    var pinPos = [];
    annos.forEach(function (a, i) {
      var off = (seen[a.key] = seen[a.key] || 0) * 6; seen[a.key]++;
      var pin = document.createElement('button');
      pin.type = 'button'; pin.className = 'av7pin'; pin.textContent = String(i + 1);
      pin.setAttribute('data-annotation-ui', 'true');
      var x = a.geometry.page.x, y = a.geometry.page.y, anchored = false;
      var ae = anchorElOf(a.key);
      if (ae && ae.getClientRects().length && a.anchor) {
        var r = ae.getBoundingClientRect();
        x = window.scrollX + r.left + a.anchor.dx; y = window.scrollY + r.top + a.anchor.dy; anchored = true;
      }
      pin.style.left = (x - 11 + off) + 'px'; pin.style.top = (y - 11 - off) + 'px';
      pinPos[i] = { x: x + off, y: y - off };
      pin.title = (a.field ? a.field + '：' + (a.value || '') + '\n' : '') + a.comment.slice(0, 60);
      pin.addEventListener('click', function (ev) { ev.stopPropagation(); openModal({ key: a.key, geometry: a.geometry, anchor: a.anchor, field: a.field, value: a.value, existing: a }, true); });
      document.body.appendChild(pin);
    });
    renderCallouts(pinPos);
    var list = document.getElementById('av7list');
    list.innerHTML = annos.length ? '' : '<div style="color:#94a3b8;padding:12px 0">暂无批注。开启批注模式后点击页面任意位置。</div>';
    annos.forEach(function (a, i) {
      var it = document.createElement('div'); it.className = 'av7item';
      var ae = anchorElOf(a.key), state = ae && ae.getClientRects().length ? '已锚定' : '坐标回退';
      it.innerHTML = '<strong>A' + pad(i + 1) + '</strong> · ' + esc(a.pinType || 'bug') + ' · ' + esc(a.status || 'open') + ' · ' + esc(a.target)
        + (a.source && a.source.file ? '<div><small>' + esc(a.source.file) + ':' + esc(a.source.line || 1) + '</small></div>' : '')
        + (a.field ? ' · <b>' + esc(a.field) + '</b>' : '')
        + '<div>' + esc(a.comment.slice(0, 120)) + '</div>'
        + '<small>' + esc(fmtXY(a.geometry)) + ' · 视口 ' + a.geometry.viewportW + ' · ' + state + '</small>'
        + '<div class="av7ops"><button type="button" data-op="loc">定位</button><button type="button" data-op="edit">编辑</button><button type="button" data-op="del">删除</button></div>';
      it.querySelector('[data-op=loc]').addEventListener('click', function () {
        var e = anchorElOf(a.key);
        if (e && e.getClientRects().length) e.scrollIntoView({ behavior: 'smooth', block: 'center' });
        else window.scrollTo(a.geometry.page.x - 200, a.geometry.page.y - 200);
      });
      it.querySelector('[data-op=edit]').addEventListener('click', function () { openModal(a, true); });
      it.querySelector('[data-op=del]').addEventListener('click', function () { annos = annos.filter(function (x) { return x !== a; }); saveLocal(); render(); });
      list.appendChild(it);
    });
  }
  /* 滚动/缩放时钉子跟元素重算（含表格内部横向滚动容器，capture 捕获） */
  var raf = 0;
  function scheduleRender() { if (!mode || raf) return; raf = requestAnimationFrame(function () { raf = 0; render(); }); }
  document.addEventListener('scroll', scheduleRender, true);
  window.addEventListener('resize', scheduleRender, { passive: true });

  function openModal(p, editing) {
    pending = p;
    document.getElementById('av7title').textContent = editing ? t('edit') : t('add');
    document.getElementById('av7ctx').textContent = targetName(p.key) + '｜' + (p.field ? p.field + '：' + (p.value || '—') + '｜' : '') + fmtXY(p.geometry) + (p.existing ? ('｜更新 ' + p.existing.id) : '');
    document.getElementById('av7comment').value = p.existing ? p.existing.comment : '';
    var typeEl = document.getElementById('av7type');
    var current = p.existing && p.existing.pinType;
    typeEl.value = (current === 'change' || current === 'question' || current === 'bug') ? current : 'bug';
    modal.classList.add('on');
    if (p.field !== undefined) showInfo(p.geometry, p.field, p.value, targetName(p.key));
    setTimeout(function () { document.getElementById('av7comment').focus(); }, 0);
  }
  function closeModal() { modal.classList.remove('on'); pending = null; hideInfo(); }

  document.getElementById('av7save').addEventListener('click', function () {
    var txt = document.getElementById('av7comment').value.trim();
    if (!txt) { alert(t('needComment')); return; }
    var kind = document.getElementById('av7type').value;
    if (kind !== 'change' && kind !== 'question') kind = 'bug';
    if (pending) {
      if (pending.existing) {
        pending.existing.comment = txt; /* 编辑既有条（钉子/列表进入） */
        pending.existing.pinType = kind;
        if (pending.source) pending.existing.source = pending.source;
        if (!pending.existing.status) pending.existing.status = 'open';
      } else {
        /* 契约 v7.1：总是新建，不再按 key 合并 */
        annos.push({
          id: 'A' + pad(++seq), key: pending.key, target: targetName(pending.key), comment: txt,
          geometry: pending.geometry, mark: null, anchor: pending.anchor || null,
          field: pending.field || '', value: pending.value || '',
          pinType: kind, status: 'open',
          source: pending.source || null,
          step: 0,
          free: pending.key.indexOf('free:') === 0, ts: Date.now(), by: me
        });
      }
        window.__av7Copied = false; saveLocal(); render();
    }
    closeModal();
  });
  document.getElementById('av7cancel').addEventListener('click', closeModal);
  document.getElementById('av7clear').addEventListener('click', function () {
    if (!annos.length) { alert('本页暂无批注'); return; }
    if (confirm(t('confirmClear'))) { annos = []; saveLocal(); render(); }
  });
  document.getElementById('av7copy').addEventListener('click', function () {
    var text = handoffPrompt(JSON.stringify(exportV7(), null, 2));
    var done = function (ok) {
      if (ok) { window.__av7Copied = true; alert('已复制 ' + annos.length + ' 条 ✓'); }
      else {
        alert('自动复制失败：已在页面左上角弹出 JSON 全文，请手动全选复制。');
        var ta = document.createElement('textarea'); ta.value = text;
        ta.setAttribute('data-annotation-ui', 'true');
        ta.style.cssText = 'position:fixed;left:8px;top:8px;width:72vw;height:60vh;z-index:99999;font:12px/1.5 monospace';
        document.body.appendChild(ta); ta.select();
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else { done(fallbackCopy(text)); }
  });
  function fallbackCopy(text) {
    var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
    ta.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { ok = false; } ta.remove(); return ok;
  }

  function setMode(on) {
    mode = on;
    document.body.classList.toggle('anno-mode', on);
    chip.textContent = 'DingCode：' + (on ? '开' : '关'); chip.classList.toggle('on', on);
    gx.style.display = gy.style.display = bubble.style.display = 'none';
    tools.style.display = on ? 'flex' : 'none';
    hideInfo();
    if (on) {
      /* v7.9.1（261008 用户裁决）：批注持久化——开启时加载既有批注，不再清空 */
      try { annos = JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch (e2) { annos = []; }
      seq = annos.length;
      render(); renderMarks(); panel.classList.add('on');
    }
    else {
      panel.classList.remove('on'); closeModal();
      saveLocal(); render();
      /* v7.9.1：退出只退模式，数据保留在 localStorage；清除唯一入口=底栏「清空」按钮 */
      document.querySelectorAll('.av7pin').forEach(function (p) { p.remove(); });
    }
  }
  chip.addEventListener('click', function () {
    if (!mode) setMode(true);
    else panel.classList.toggle('on'); /* 模式开启时点 chip=收起/展开面板；退出走面板「退出批注」或 ESC */
  });
  document.getElementById('av7hide').addEventListener('click', function (e) { e.stopPropagation(); panel.classList.remove('on'); });
  document.getElementById('av7exit').addEventListener('click', function (e) { e.stopPropagation(); requestExit(); });
  function requestExit() {
    /* v7.9.1：退出不清数据，提示语同步改；未复制仍提醒（交付=复制 JSON） */
    if (annos.length && !window.__av7Copied) {
      if (!confirm('退出批注模式？\n批注仍保留在本页（重新开启可见、可继续编辑）；如需交给开发请先点「复制 JSON」。')) return;
    }
    setMode(false);
  }
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Delete' || e.key === 'Backspace') && mode && selected >= 0 && !modal.classList.contains('on')) {
      var tag = e.target && e.target.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
        annos.splice(selected, 1);
        selected = -1;
        saveLocal(); render();
        e.preventDefault();
        return;
      }
    }
    if (e.key !== 'Escape' || !mode) return;
    if (modal.classList.contains('on')) { closeModal(); return; }
    requestExit();
  });

  document.addEventListener('mousemove', function (e) {
    if (!mode) return;
    gx.style.display = gy.style.display = bubble.style.display = 'block';
    gx.style.left = e.clientX + 'px'; gx.style.top = e.clientY + 'px';
    gy.style.left = e.clientX + 'px'; gy.style.top = e.clientY + 'px';
    bubble.textContent = 'client(' + e.clientX + ',' + e.clientY + ') page(' + (e.clientX + window.scrollX) + ',' + (e.clientY + window.scrollY) + ')';
    bubble.style.left = (e.clientX + 14 + 160 > window.innerWidth ? e.clientX - 174 : e.clientX + 14) + 'px';
    bubble.style.top = (e.clientY + 18 + 30 > window.innerHeight ? e.clientY - 34 : e.clientY + 18) + 'px';
  }, true);

  function placedPin(a) {
    var x = a.geometry.page.x, y = a.geometry.page.y;
    var ae = anchorElOf(a.key);
    if (ae && ae.getClientRects().length && a.anchor) {
      var r = ae.getBoundingClientRect();
      x = window.scrollX + r.left + a.anchor.dx;
      y = window.scrollY + r.top + a.anchor.dy;
    }
    return { x: x, y: y };
  }
  function hitAnno(px, py) {
    for (var i = annos.length - 1; i >= 0; i--) {
      var a = annos[i];
      if (a.geometry && a.geometry.page) {
        var p = placedPin(a);
        if (Math.hypot(px - p.x, py - p.y) <= 14) return i;
      }
    }
    return -1;
  }
  function moveAnno(a, dx, dy) {
    if (a.anchor) { a.anchor.dx += dx; a.anchor.dy += dy; }
    if (a.geometry && a.geometry.page) {
      a.geometry.page.x = Math.round(a.geometry.page.x + dx);
      a.geometry.page.y = Math.round(a.geometry.page.y + dy);
    }
  }

  /* 标记绘制（260922 v7.6）：箭头/聚光灯拖拽；完成后弹批注表单；误触（<8px）丢弃 */
  var suppressClick = false;
  document.addEventListener('mousedown', function (e) {
    if (!mode) return;
    if (e.target.closest && e.target.closest('#av7chip,#av7tools,#av7panel,#av7modal,#av7bar,#av7info')) return;
    var page = { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY };
    if (curTool === 'select') {
      var handle = null;
      if (handle) dragSel = { handle: handle, x: page.x, y: page.y };
      else {
        selected = hitAnno(page.x, page.y);
        dragSel = selected >= 0 ? { handle: null, x: page.x, y: page.y } : null;
      }
      suppressClick = true;
      render();
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
  }, true);
  document.addEventListener('mousemove', function (e) {
    if (dragSel && selected >= 0 && annos[selected]) {
      var p = { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY };
      moveAnno(annos[selected], p.x - dragSel.x, p.y - dragSel.y);
      dragSel.x = p.x; dragSel.y = p.y;
      render();
      return;
    }
  }, true);
  document.addEventListener('mouseup', function (e) {
    if (dragSel) { dragSel = null; saveLocal(); return; }
  }, true);

  document.addEventListener('click', function (e) {
    if (!mode) return;
    if (suppressClick) { suppressClick = false; return; }
    if ((curTool === 'select' || curTool === 'text') && e.target.closest && e.target.closest('.av7pin,.av7arrow,.av7spot,.av7shape,.av7text')) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      return;
    }
    if (curTool !== 'point') return;
    if (e.target.closest && e.target.closest('#av7chip,#av7tools,#av7bar,#av7panel,#av7modal,.av7pin,#av7info,.av7arrow,.av7spot,.av7shape,.av7text')) return;
    /* stopImmediatePropagation：拦掉后注册的 outside-close 委托（MO 下钻等），标注点击不得折叠页面状态 */
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    var client = { x: e.clientX, y: e.clientY };
    var page = { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY };
    var key = keyOf(e.target) || ('free:' + page.x + ',' + page.y);
    var fi = fieldInfoOf(e.target);
    var ae = anchorElOf(key);
    var anchor = null;
    if (ae) { var r = ae.getBoundingClientRect(); anchor = { dx: page.x - (window.scrollX + r.left), dy: page.y - (window.scrollY + r.top) }; }
    openModal({ key: key, geometry: { client: client, page: page, viewportW: window.innerWidth, viewportH: window.innerHeight, scrollX: window.scrollX, scrollY: window.scrollY }, anchor: anchor, field: fi.field, value: fi.value, source: sourceFromElement(e.target), existing: null }, false);
  }, true);

  /* 三级管理员门（260920 全站版）：①页面自定义 ANNO_ADMIN_CHECK() 回调 ②页面自定义 window.ANNO_V7_ADMIN / 门户 annoPortalAdmin ③?anno=1 会话级解锁（公开页管理员自救通道） */
  var chipShown = false;
  function refreshAdminGate() {
    function grant(who) { me = who; if (!chipShown) { chipShown = true; chip.style.display = 'block'; } }
    if (chipShown || !document.body) return;
    if (typeof window.ANNO_ADMIN_CHECK === 'function') { try { Promise.resolve(window.ANNO_ADMIN_CHECK()).then(function (u) { if (u) grant(String(u)); }); } catch (e) {} }
    if (window.ANNO_V7_ADMIN === true) grant('admin');
    try { if (sessionStorage.getItem('annoPortalAdmin') === '1') grant('admin'); } catch (e) {}
    try {
      if (new URLSearchParams(location.search).get('anno') === '1') { sessionStorage.setItem('annoUnlocked', '1'); localStorage.setItem('annoUnlocked', '1'); }
      var unlocked = false;
      try { unlocked = sessionStorage.getItem('annoUnlocked') === '1' || localStorage.getItem('annoUnlocked') === '1'; } catch (e2) {}
      if (unlocked) grant('admin');
    } catch (e) {}
  }
  setInterval(refreshAdminGate, 3000); refreshAdminGate();
  /* 公开页免参数解锁（260921：用户实测「?anno=1 记不住」）：chip 未显示时右下角给低调 ✎ 入口，点击=本设备解锁；ANNO_HIDE_UNLOCK=true 可隐藏 */
  if (!window.ANNO_HIDE_UNLOCK) {
    var ub = document.createElement('button');
    ub.type = 'button'; ub.id = 'av7unlock';
    ub.setAttribute('data-annotation-ui', 'true');
    ub.title = t('unlock');
    ub.textContent = '✎ ' + t('unlock');
    ub.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99992;background:#0f172acc;color:#cbd5e1;border:1px solid #334155;border-radius:8px;padding:5px 11px;font:12px sans-serif;cursor:pointer;opacity:.55';
    ub.addEventListener('mouseenter', function () { ub.style.opacity = '1'; });
    ub.addEventListener('mouseleave', function () { ub.style.opacity = '.55'; });
    ub.addEventListener('click', function () {
      try { localStorage.setItem('annoUnlocked', '1'); sessionStorage.setItem('annoUnlocked', '1'); } catch (e) {}
      ub.remove(); refreshAdminGate();
    });
    (function () {
      var put = function () { if (!chipShown && document.body && !document.getElementById('av7unlock')) document.body.appendChild(ub); else if (chipShown && document.getElementById('av7unlock')) ub.remove(); };
      setInterval(put, 3000); put();
    })();
  }
  /* 旧版批注入口压制：检测到旧实现按钮则隐藏（旧代码成死代码，不再双轨） */
  var legacyBtn = document.getElementById('btn-anno-mode');
  if (legacyBtn) legacyBtn.style.display = 'none';

  /* ===== 页内桥 anno-bridge v1（anno-bridge）=====
     桌面钉(AnnoOverlay)↔页面钉坐标同步：管理员态探测本机桥服务(127.0.0.1:8763)，
     轮询取 resolve 请求 → elementsFromPoint 反查元素 → POST answer；
     App 侧择优写入桌面钉 pin.page（key/field/value 与本页批注同源语义）。
     无桥(App 未跑)→探测失败安静、30s 低频重试；非管理员态不启动。 */
  var AV7_BRIDGE = 'http://127.0.0.1:8763';
  function bridgeFetch(url, options) {
    var bridge = window.DINGCODE_BRIDGE_FETCH || window.DINGAI_BRIDGE_FETCH;
    if (typeof bridge === 'function') return bridge(url, options || {});
    return fetch(url, options);
  }
  var av7bridge = null;   // {client, token, since, pollTimer}

  /* @source-start */
  function decodeVLQ(str) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var i = 0, values = [];
    while (i < str.length) {
      var value = 0, shift = 0, digit = 0;
      do {
        digit = chars.indexOf(str.charAt(i++));
        if (digit < 0) return values;
        value += (digit & 31) * Math.pow(2, shift);
        shift += 5;
      } while (digit & 32);
      values.push((value & 1) ? -(value >> 1) : (value >> 1));
    }
    return values;
  }
  function originalPosition(map, genLine, genColumn) {
    if (!map || !map.mappings) return null;
    var lines = String(map.mappings).split(';');
    var srcIdx = 0, srcLine = 0, srcCol = 0;
    var best = null;
    for (var li = 0; li < lines.length && li < genLine; li++) {
      var genCol = 0;
      var segs = lines[li] ? lines[li].split(',') : [];
      for (var s = 0; s < segs.length; s++) {
        if (!segs[s]) continue;
        var v = decodeVLQ(segs[s]);
        if (!v.length) continue;
        genCol += v[0] || 0;
        if (v.length >= 4) {
          srcIdx += v[1] || 0;
          srcLine += v[2] || 0;
          srcCol += v[3] || 0;
          if (li === genLine - 1 && genCol <= genColumn) {
            best = { file: (map.sources || [])[srcIdx] || '', line: srcLine + 1, column: srcCol + 1 };
          }
        }
      }
    }
    return best;
  }
  function attrOf(el, name) {
    if (!el) return '';
    if (typeof el.getAttribute === 'function') return el.getAttribute(name) || '';
    return (el.attrs && el.attrs[name]) || '';
  }
  function componentName(type) {
    if (!type) return '';
    if (typeof type === 'string') return type;
    return type.displayName || type.name || type.__name || '';
  }
  function applySourceMap(source, map) {
    if (!source || !map) return source;
    var base = String(source.file || '').split('?')[0].split('/').pop();
    var mapFile = String(map.file || '').split('/').pop();
    if (!mapFile || mapFile !== base) return source;
    var mapped = originalPosition(map, source.line || 1, Math.max(0, (source.column || 1) - 1));
    if (!mapped || !mapped.file) return source;
    return { framework: source.framework, component: source.component || '', file: mapped.file, line: mapped.line, column: mapped.column, mapped: true };
  }
  function sourceFromElement(el) {
    var node = el, guard = 0, found = null;
    while (node && guard++ < 12 && !found) {
      var path = attrOf(node, 'data-insp-path') || attrOf(node, 'data-source');
      if (path && path.indexOf(':') > 0) {
        var bits = path.split(':');
        found = { framework: 'inspector', component: '', file: bits.slice(0, -2).join(':') || bits[0], line: parseInt(bits[bits.length - 2], 10) || 0, column: parseInt(bits[bits.length - 1], 10) || 1 };
        break;
      }
      var fileAttr = attrOf(node, 'data-source-file');
      if (fileAttr) {
        found = { framework: 'inspector', component: attrOf(node, 'data-source-component') || '', file: fileAttr, line: parseInt(attrOf(node, 'data-source-line'), 10) || 1, column: parseInt(attrOf(node, 'data-source-column'), 10) || 1 };
        break;
      }
      var fiber = node.fiber || null;
      if (!fiber) {
        var keys = Object.keys(node);
        for (var k = 0; k < keys.length; k++) {
          if (keys[k].indexOf('__reactFiber') === 0 || keys[k].indexOf('__reactInternalInstance') === 0) { fiber = node[keys[k]]; break; }
        }
      }
      var walked = 0;
      while (fiber && walked++ < 25) {
        var src = fiber._debugSource;
        if (src && src.fileName) {
          found = { framework: 'react', component: componentName(fiber.type), file: src.fileName, line: src.lineNumber || 1, column: src.columnNumber || 1 };
          break;
        }
        fiber = fiber._debugOwner || fiber.return || null;
      }
      if (found) break;
      var vue = node.__vueParentComponent || node.__vue__ || null;
      if (vue) {
        var vtype = vue.type || (vue.$options) || {};
        var vfile = vtype.__file || (vue.$options && vue.$options.__file) || '';
        if (vfile) {
          found = { framework: node.__vue__ ? 'vue2' : 'vue', component: componentName(vtype) || (vue.$options && vue.$options.name) || '', file: vfile, line: vtype.__line || 1, column: 1 };
          break;
        }
      }
      var svelte = node.__svelte_meta;
      if (svelte && svelte.loc) {
        found = { framework: 'svelte', component: '', file: svelte.loc.file || svelte.loc.filename || '', line: svelte.loc.line || 1, column: svelte.loc.column || 1 };
        break;
      }
      node = node.parentElement || node.parent || null;
    }
    if (!found) return null;
    var maps = (typeof window !== 'undefined' && (window.__DINGCODE_SOURCE_MAPS || window.__DINGAI_SOURCE_MAPS)) || [];
    for (var m = 0; m < maps.length; m++) found = applySourceMap(found, maps[m]) || found;
    return found;
  }
  /* @source-end */
  /* 视口坐标→元素描述（与批注点击同源：keyOf/fieldInfoOf/targetName 复用） */
  function describePoint(cx, cy) {
    var list = [];
    try { list = document.elementsFromPoint(cx, cy) || []; } catch (e) {}
    var t = null;
    for (var i = 0; i < list.length; i++) {
      if (!list[i].closest || !list[i].closest('[data-annotation-ui]')) { t = list[i]; break; }
    }
    if (!t) t = list[0] || document.body;
    var key = keyOf(t), fi = fieldInfoOf(t);
    var txt = (t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    var rect = t.getBoundingClientRect ? t.getBoundingClientRect() : { left: cx, top: cy };
    return {
      key: key || ('free:' + Math.round(cx + window.scrollX) + ',' + Math.round(cy + window.scrollY)),
      target: key ? targetName(key) : '自由位置',
      field: fi.field, value: fi.value, text: txt,
      anchorDx: cx - rect.left, anchorDy: cy - rect.top,
      source: sourceFromElement(t)
    };
  }
  function av7Describe(req) {
    /* 全局点(主屏左上原点,JS screen 系)→本页视口 CSS 坐标 */
    var vpX = window.screenX, vpY = window.screenY + (window.outerHeight - window.innerHeight);
    var cx = req.gx - vpX, cy = req.gy - vpY;
    var hit = cx >= 0 && cx < window.innerWidth && cy >= 0 && cy < window.innerHeight;
    var o = {
      hit: hit,
      winScreenX: window.screenX, winScreenY: window.screenY,
      outerW: window.outerWidth, outerH: window.outerHeight,
      dpr: window.devicePixelRatio, visibility: document.visibilityState,
      title: document.title   /* 261019a 加：钉 JSON pin.page 可肉眼核对是否抓对标签页 */
    };
    if (!hit) return o;
    var d = describePoint(cx, cy);
    o.clientX = Math.round(cx); o.clientY = Math.round(cy);
    o.pageX = Math.round(cx + window.scrollX); o.pageY = Math.round(cy + window.scrollY);
    o.scrollX = Math.round(window.scrollX); o.scrollY = Math.round(window.scrollY);
    o.viewportW = window.innerWidth; o.viewportH = window.innerHeight;
    o.key = d.key; o.target = d.target; o.field = d.field; o.value = d.value; o.text = d.text;
    if (d.source) o.source = d.source;
    o.anchorKey = d.key; o.anchorDx = Math.round(d.anchorDx || 0); o.anchorDy = Math.round(d.anchorDy || 0);
    return o;
  }
  function av7Answer(req) {
    var b = av7bridge; if (!b || b.client == null) return;
    var o = av7Describe(req);
    o.client = b.client; o.token = b.token; o.reqId = req.id; o.url = location.href;
    /* text/plain=简单请求免 CORS preflight(App 手写 HTTP 不处理 OPTIONS) */
    bridgeFetch(AV7_BRIDGE + '/answer', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) }).catch(function () {});
  }
  function av7Poll() {
    var b = av7bridge; if (!b || b.client == null) return;
    bridgeFetch(AV7_BRIDGE + '/pending?client=' + b.client + '&token=' + encodeURIComponent(b.token) + '&since=' + b.since, { cache: 'no-store' })
      .then(function (r) {
        if (r.status === 403) {  /* App 重启→token 变→重注册 */
          b.client = null; b.token = null;
          try { clearInterval(b.pollTimer); } catch (e) {}
          setTimeout(av7Probe, 1000);
          return null;
        }
        return r.json();
      })
      .then(function (j) {
        if (!j || !j.requests) return;
        b.since = j.seq;
        j.requests.forEach(function (rq) { av7Answer(rq); });
      })
      .catch(function () {});
  }
  function av7State(phase, extra) {
    try {
      var b = av7bridge;
      window.__AV7_BRIDGE_STATE = Object.assign({
        phase: phase, client: b ? b.client : null,
        es: b && b.es ? b.es.readyState : null,   // 0=connecting 1=open 2=closed
        since: b ? b.since : null
      }, extra || {});
    } catch (e) {}
  }
  function av7Probe() {
    var b = av7bridge; if (!b) return;
    bridgeFetch(AV7_BRIDGE + '/ping', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.token || !av7bridge) return;
        b.client = j.client; b.token = j.token; b.since = 0;
        av7State('probed');
        av7SSE();
        if (!b.pollTimer) { b.pollTimer = setInterval(av7Poll, 1500); av7Poll(); }
      })
      .catch(function () { setTimeout(av7Probe, 30000); });   /* App 未跑→安静低频重试 */
  }
  /* SSE 订阅(261014b):批注时浏览器必在后台,轮询 timer 被浏览器节流到 ~1 次/分钟,
     网络推送不受节流——SSE 是生产场景可靠通道;轮询保留为前台兜底(answer 幂等) */
  function av7SSE() {
    var b = av7bridge; if (!b || b.client == null) return;
    if (b.es) { try { b.es.close(); } catch (e) {} }
    try {
      var es = new EventSource(AV7_BRIDGE + '/events?client=' + b.client + '&token=' + encodeURIComponent(b.token));
      b.es = es;
      es.onopen = function () { av7State('sse-open'); };
      es.onmessage = function (ev) {
        try { av7State('sse-msg'); av7Answer(JSON.parse(ev.data)); } catch (e) {}
      };
      es.addEventListener('track', function (ev) {
        try {
          var msg = JSON.parse(ev.data);
          var bNow = av7bridge; if (!bNow || bNow.client == null) return;
          var positions = [];
          (msg.pins || []).forEach(function (pin) {
            var el = anchorElOf(pin.key);
            if (!el || !el.getClientRects().length) { positions.push({ id: pin.id, ok: false }); return; }
            var r = el.getBoundingClientRect();
            var chrome = window.outerHeight - window.innerHeight;
            var dx = +pin.dx || 0, dy = +pin.dy || 0;
            positions.push({
              id: pin.id, ok: true,
              screenX: window.screenX + r.left + dx,
              screenY: window.screenY + chrome + r.top + dy,
              pageX: Math.round(window.scrollX + r.left + dx),
              pageY: Math.round(window.scrollY + r.top + dy),
              scrollX: Math.round(window.scrollX), scrollY: Math.round(window.scrollY),
              clientX: Math.round(r.left + dx), clientY: Math.round(r.top + dy)
            });
          });
          if (!positions.length) return;
          bridgeFetch(AV7_BRIDGE + '/track', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ client: bNow.client, token: bNow.token, positions: positions }) }).catch(function () {});
        } catch (e2) {}
      });
      es.onerror = function () {
        try { es.close(); } catch (e2) {}
        if (av7bridge === b) { b.es = null; setTimeout(function () { if (av7bridge === b && b.client != null) av7SSE(); else av7Probe(); }, 3000); }
      };
    } catch (e3) { /* EventSource 不可用→纯轮询 */ }
  }
  (function av7BridgeStart() {
    setInterval(function () { if (chipShown && !av7bridge) { av7bridge = { client: null, token: null, since: 0, pollTimer: null }; av7Probe(); } }, 3000);
    if (chipShown) { av7bridge = { client: null, token: null, since: 0, pollTimer: null }; av7Probe(); }
  })();
})();

window.__AV7_BUILD='261019a';
