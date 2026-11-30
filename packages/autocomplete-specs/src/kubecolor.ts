// Kubecolor (https://github.com/dty1er/kubecolor) takes identical arguments to kubectl.
const completionSpec: Fig.Spec = {
  name: "kubecolor",
  loadSpec: "kubectl",
};

export default completionSpec;
