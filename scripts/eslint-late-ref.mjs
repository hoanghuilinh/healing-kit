// Luật ESLint: trong effect, đừng đọc `ref.current!` của phần tử DOM bên trong một hàm chạy sau (rAF, timer, observer, sự kiện).
// React xoá ref trước khi dọn effect, nên một nhịp còn chờ có thể đọc phải null và làm đỏ console. Giữ sẵn phần tử ở đầu effect.
// Hàm của useEffectEvent luôn chạy sau, nên trong đó không đọc `ref.current!` ở đâu cả: nhận phần tử từ effect gọi nó.
// Đi vòng qua một hàm phụ của component (`const measure = () => box.current!...`) cũng vậy: hàm phụ nhận phần tử làm tham số.
const isFunction = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node.type);
const calls = (node, name) => node?.type === "CallExpression" && name.test(node.callee.property?.name ?? node.callee.name ?? "");
const isEffect = (node) => calls(node, /use(Layout)?Effect$/);
const isEvent = (node) => calls(node, /useEffectEvent$/);

const lateRef = {
  meta: { type: "problem", schema: [], messages: { late: "{{name}}.current! được đọc trong một hàm chạy sau. Giữ phần tử vào một biến ở đầu effect.", event: "{{name}}.current! được đọc trong hàm của useEffectEvent. Nhận phần tử từ effect gọi nó.", through: "{{call}}() đọc {{name}}.current!, mà ở đây nó chạy sau. Đưa phần tử vào {{call}} làm tham số." } },
  create(context) {
    const { sourceCode } = context;
    const refs = new Set();
    /** Hàm phụ của component, và ref mà nó đọc. */
    const reads = new Map();
    /** Mọi lời gọi hàm phụ: ai gọi, và lúc đó có phải là chạy sau không. */
    const uses = [];
    /** Hàm này chạy ngay trong effect, chạy sau, hay nằm trong một hàm phụ có tên. */
    const place = (node) => {
      const within = sourceCode.getAncestors(node).filter(isFunction);
      const effect = within.findIndex((one) => isEffect(one.parent) && one.parent.arguments[0] === one);
      if (effect >= 0) return { late: effect < within.length - 1 && "late" };
      if (within.some((one) => isEvent(one.parent) && one.parent.arguments[0] === one)) return { late: "event" };
      const helper = within.find((one, i) => i > 0 && (one.id?.name ?? (one.parent.type === "VariableDeclarator" && one.parent.id.name)));
      return { late: false, helper: helper && (helper.id?.name ?? helper.parent.id.name) };
    };
    return {
      VariableDeclarator({ id, init }) {
        if (id.type === "Identifier" && init?.type === "CallExpression" && /useRef<\s*(HTML|SVG|Element)/.test(sourceCode.getText(init))) refs.add(id.name);
      },
      TSNonNullExpression(node) {
        const read = node.expression;
        if (read.type !== "MemberExpression" || read.property.name !== "current" || !refs.has(read.object.name)) return;
        const { late, helper } = place(node);
        if (late) context.report({ node, messageId: late, data: { name: read.object.name } });
        else if (helper) reads.set(helper, read.object.name);
      },
      CallExpression(node) {
        if (node.callee.type === "Identifier") uses.push({ node, name: node.callee.name, ...place(node) });
      },
      "Program:exit"() {
        // Hàm phụ gọi hàm phụ khác thì cũng tính.
        for (let more = true; more; ) {
          more = false;
          for (const { name, helper } of uses) if (helper && reads.has(name) && !reads.has(helper)) more = Boolean(reads.set(helper, reads.get(name)));
        }
        for (const { node, name, late } of uses) if (late && reads.has(name)) context.report({ node, messageId: "through", data: { call: name, name: reads.get(name) } });
      },
    };
  },
};

export default lateRef;
