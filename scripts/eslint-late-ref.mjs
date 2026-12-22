// Luật ESLint: trong effect, đừng đọc `ref.current!` của phần tử DOM bên trong một hàm chạy sau (rAF, timer, observer, sự kiện).
// React xoá ref trước khi dọn effect, nên một nhịp còn chờ có thể đọc phải null và làm đỏ console. Giữ sẵn phần tử ở đầu effect.
const isFunction = (node) => /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(node.type);
const isEffect = (node) => node?.type === "CallExpression" && /use(Layout)?Effect$/.test(node.callee.property?.name ?? node.callee.name ?? "");

const lateRef = {
  meta: { type: "problem", schema: [], messages: { late: "{{name}}.current! được đọc trong một hàm chạy sau. Giữ phần tử vào một biến ở đầu effect." } },
  create(context) {
    const { sourceCode } = context;
    const refs = new Set();
    return {
      VariableDeclarator({ id, init }) {
        if (id.type === "Identifier" && init?.type === "CallExpression" && /useRef<\s*(HTML|SVG|Element)/.test(sourceCode.getText(init))) refs.add(id.name);
      },
      TSNonNullExpression(node) {
        const read = node.expression;
        if (read.type !== "MemberExpression" || read.property.name !== "current" || !refs.has(read.object.name)) return;
        const within = sourceCode.getAncestors(node).filter(isFunction);
        const effect = within.findIndex((one) => isEffect(one.parent) && one.parent.arguments[0] === one);
        if (effect >= 0 && effect < within.length - 1) context.report({ node, messageId: "late", data: { name: read.object.name } });
      },
    };
  },
};

export default lateRef;
