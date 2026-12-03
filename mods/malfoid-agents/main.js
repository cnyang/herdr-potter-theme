// 修改自 Traveler：魔法學院四態角色卡，跟隨 Herdr 即時狀態。
import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, run, openOverlay, setAgentOrder, layout, theme, window, setShared } from "herdr";
import { SIDEBAR_WIDTH, TICK_MS, frameColor, iconKind, iconSrc, nextSidebarWidth, phaseOffset, spritePath, stateFor, statusText } from "./lib.js";

import { theme as cornerTheme } from "herdr";
import { div as cornerDiv } from "gpui-kit";

// 節點 background 的圖片不吃 radius，方角會露在圓角外；從外側用 canvas 色粗框蓋住四個角。
// r = 開口半徑（卡片圓角）；bottom=false 只遮上緣（pane 標題列）；border=true 補 1px 邊框（面板本身沒畫邊框時）。
const withCorners = (el, r, bottom = true, border = false) => {
  const t = cornerTheme(), w = 24;
  return cornerDiv().relative().size_full().overflow_hidden().child(el)
    .child(cornerDiv().absolute().top(-w).left(-w).right(-w).bottom(bottom ? -w : -400).border(w).border_color(t.canvas).rounded(r + w))
    .when(border, (e) => e.child(cornerDiv().absolute().top(0).left(0).right(0).bottom(0).rounded(r).border_1().border_color(t.border)));
};

const sidebarWidth = () => layout()?.children?.find(n => n.id === "sidebar")?.size?.px ?? SIDEBAR_WIDTH;

// macOS 收合後 traffic lights 佔滿 chrome 列，展開鈕只能放在這裡。
function toggleSidebar() {
  const px = sidebarWidth();
  setShared("sidebar.collapsed", px >= 160); // 舊版模組仍讀這個旗標
  run("layout.resize", { id: "sidebar", px: nextSidebarWidth(px, window()?.platform) });
}

// 選中卡片整圈 3px 框線：absolute 疊層往外 1px 蓋住原本 1px 框，不改 border 寬度所以卡片排版不跳動。
// 顏色沿用 frameColor（blocked 仍是金框）；必須是最後一個 child 才會畫在內容上面。
const focusRing = (color, r) => div().absolute().top(-1).left(-1).right(-1).bottom(-1).border(3).border_color(color).rounded(r);

function programIcon(p, t) {
  return iconKind(p) === "svg"
    ? svg(p.icon).size(14).flex_none().text_color(t.foreground)
    : image(iconSrc(p)).w(14).h(14).flex_none();
}

class Malfoid extends View {
  init(_props, cx) {
    // 只在有 agent 工作時重繪；各卡錯開切換，間隔等於最短切換間距，不是動畫計時器。
    cx.timer.every(TICK_MS, (cx) => {
      if (agents().some((a) => a.status === "working")) cx.notify();
    });
  }

  card(a, t, collapsed, now) {
    const state = stateFor(a.status);
    const frame = frameColor(state, a.focused, t, collapsed);
    if (collapsed) {
      return div().id(`malfoid-${a.address}`).p(4).rounded(8).border(1)
        .border_color(frame).cursor_pointer().relative().when(a.focused, el => el.bg(t.selected))
        .on_click(() => run("agent.focus", { terminal: a.address }))
        .child(image("mods/malfoid-agents/art/portrait.png").size(42).rounded(6))
        .when(a.focused, el => el.child(focusRing(frame, 8)));
    }
    const statusColor = t[state];
    return h_flex()
      .id(`malfoid-${a.address}`)
      .w_full()
      .flex_none()
      .p(6)
      .gap(8)
      .items_center()
      // 選中：框線 border→accent 同是綠色系不夠明顯，再加 accent 淡底（t.selected）＋名稱 accent 色
      .bg(a.focused ? t.selected : `${t.surface}c8`)
      .border(1)
      .border_color(frame).rounded(10)
      .cursor_pointer()
      .hover((s) => s.bg(t.hover))
      .on_click(() => run("agent.focus", { terminal: a.address }))
      // 雙擊改名（同 tabs）：卡片標題是 tab_name，所以改的是所屬 tab；不帶 name 會跳出輸入框
      .on_mouse_down("left", (e) => { if (e.click_count === 2) run("tab.rename", { id: a.tab }); })
      // 右鍵開內建 tab 選單（Rename / New tab / Close），同 tabs 的做法
      .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: a.tab, space: a.space } } }); })
      .relative()
      .child(image(spritePath(state, now)).w(72).h(96).flex_none())
      .child(
        v_flex()
          .flex_1()
          .min_w(0)
          .gap(4)
          .child(
            h_flex()
              .w_full()
              .min_w(0)
              .gap(8)
              .items_center()
              .child(div().flex_1().min_w(0).truncate().font_semibold().when(a.focused, el => el.text_color(t.accent)).child(a.tab_name || a.address))
              // 位址（t98 之類）就是 herdr-core read/send 用的 ID：顯示在卡片上，才能指定 agent A 去讀 agent B
              .child(div().flex_none().px(4).rounded(4).border(1).border_color(t.border).text_size(10).text_color(t.dim).child(a.address)),
          )
          .child(h_flex().gap(6).items_center()
            .child(div().size(6).rounded_full().bg(statusColor)
              .when(state === "working", el => el.loop("opacity", { from: 0.35, to: 1, period: 1600 })))
            .child(div().text_size(11).text_color(statusColor).child(statusText(state, now))))
          .child(h_flex().w_full().min_w(0).gap(4).items_center()
            .when(Boolean(iconKind(a.program)), el => el.child(programIcon(a.program, t)))
            .child(div().flex_1().min_w(0).text_size(10).text_color(t.dim).truncate().child(a.program?.name || "Agent"))),
      )
      .when(a.focused, el => el.child(focusRing(frame, 10)));
  }

  render() {
    const t = theme();
    const list = agents();
    const now = Date.now();
    const collapsed = sidebarWidth() < 160;
    setAgentOrder(list.map((a) => a.address));
    return v_flex()
      .id("malfoid")
      .size_full()
      .min_h(0)
      .text_color(t.foreground)
      .text_size(13)
      .when(!collapsed, el => el.child(h_flex().h(30).px(14).items_center()
        .child(div().text_size(11).text_color(t.dim).child("Agents"))))
      .child(
        v_flex()
          .flex_1()
          .min_h(0)
          .gap(6)
          .p(6)
          .overflow_y_scrollbar()
          .children(list.map((a, i) => this.card(a, t, collapsed, now + phaseOffset(i))))
          .when(list.length === 0, (el) =>
            el.child(v_flex().items_center().gap(12).p(12)
              .child(image(spritePath("idle")).w(collapsed ? 42 : 120).h(collapsed ? 56 : 160))
              .when(!collapsed, row => row.child(div().text_size(12).text_color(t.dim).child("等待 Agent 加入")))),
          ),
      )
      .when(collapsed, el => el.child(h_flex().h(28).flex_none().items_center().justify_center()
        .child(div().id("sidebar-expand").px(8).rounded(6).text_color(t.dim)
          .hover(s => s.bg(t.hover).text_color(t.foreground))
          .tooltip("Expand sidebar")
          .on_click(toggleSidebar)
          .child("»"))));
  }
}

export default class extends Malfoid {
  render(cx) { return withCorners(super.render(cx), 13); }
}
