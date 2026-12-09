# Primary Source: Eigenvalues and Eigenvectors — Geometric Intuition

**Reference**: Gilbert Strang, *Introduction to Linear Algebra* (5th ed.), Chapter 6, §§ 6.1–6.2 ("Introduction to Eigenvalues" & "Diagonalizing a Matrix").

## 1. Linear Transformations and Invariant Lines
A $2 \times 2$ matrix $A$ acts as a linear transformation mapping every vector $x \in \mathbb{R}^2$ to $Ax$, warping the entire coordinate grid while keeping the origin fixed and grid lines parallel and evenly spaced.

Most vectors are knocked off their original span (the line through the origin and $x$). However, certain special nonzero vectors $v \neq \mathbf{0}$ stay strictly on their own line: the matrix merely scales them by a scalar factor $\lambda$:
$$A v = \lambda v.$$
Here $v$ is an **eigenvector** and $\lambda$ is its corresponding **eigenvalue**.

### Concrete Worked Example
Consider the upper-triangular shear-stretch matrix:
$$A = \begin{pmatrix} 3 & 1 \\ 0 & 2 \end{pmatrix}.$$
- Applying $A$ to $v_1 = \begin{pmatrix} 1 \\ 0 \end{pmatrix}$ yields $A v_1 = \begin{pmatrix} 3 \\ 0 \end{pmatrix} = 3 v_1$, so $\lambda_1 = 3$.
- Applying $A$ to $v_2 = \begin{pmatrix} -1 \\ 1 \end{pmatrix}$ yields $A v_2 = \begin{pmatrix} -2 \\ 2 \end{pmatrix} = 2 v_2$, so $\lambda_2 = 2$.
- By contrast, the standard basis vector $e_2 = \begin{pmatrix} 0 \\ 1 \end{pmatrix}$ maps to $A e_2 = \begin{pmatrix} 1 \\ 2 \end{pmatrix}$, tilted off the vertical axis — it is **not** an eigenvector.

## 2. 3D Quadratic Form & Principal Axes (Symmetric Case)
For a real symmetric matrix $S = S^T$ such as $S = \begin{pmatrix} 3 & 1 \\ 1 & 2 \end{pmatrix}$, the quadratic form $q(x) = x^T S x$ defines a smooth 3D paraboloid bowl over the $(x_1, x_2)$ plane.
- Its eigenvectors are strictly orthogonal ($v_1 \perp v_2$) and align with the principal major and minor axes of the elliptical level contours $x^T S x = c$.
- Along the unit circle $\|x\| = 1$, the Rayleigh quotient $R(x) = \frac{x^T S x}{x^T x}$ attains its global maximum at the largest eigenvalue $\lambda_{\max}$ and its global minimum at $\lambda_{\min}$.

## 3. Finding Eigenvalues: The Characteristic Polynomial
Rewrite $A v = \lambda v$ by inserting the identity matrix $I$:
$$(A - \lambda I) v = \mathbf{0}.$$
Because an eigenvector must be nonzero ($v \neq \mathbf{0}$), the matrix $A - \lambda I$ must have a nontrivial null space — geometrically, it squishes space into a lower dimension (zero area/volume). Therefore its determinant must vanish:
$$\det(A - \lambda I) = 0.$$
For our worked example $A = \begin{pmatrix} 3 & 1 \\ 0 & 2 \end{pmatrix}$:
$$\det\begin{pmatrix} 3 - \lambda & 1 \\ 0 & 2 - \lambda \end{pmatrix} = (3 - \lambda)(2 - \lambda) = 0 \implies \lambda_1 = 3,\; \lambda_2 = 2.$$
Moreover, two universal invariants hold for every matrix:
$$\operatorname{tr}(A) = \sum_i \lambda_i = 3 + 2 = 5, \qquad \det(A) = \prod_i \lambda_i = 3 \times 2 = 6.$$

## 4. Question Pause: Pure Rotation in 2D
Consider the $90^\circ$ counterclockwise rotation matrix in $\mathbb{R}^2$:
$$R_{90^\circ} = \begin{pmatrix} 0 & -1 \\ 1 & 0 \end{pmatrix}.$$
**Question**: Why does $R_{90^\circ}$ have no real eigenvectors, and what does its characteristic polynomial $\det(R_{90^\circ} - \lambda I) = \lambda^2 + 1 = 0$ reveal?
- Geometrically, rotating the plane by $90^\circ$ turns *every* nonzero real vector off its original line.
- Algebraically, $\lambda^2 + 1 = 0$ yields purely imaginary eigenvalues $\lambda = \pm i \notin \mathbb{R}$.

## 5. Eigendecomposition and Fast Matrix Powers
When an $n \times n$ matrix $A$ has $n$ linearly independent eigenvectors placed as columns of $V = [v_1, \dots, v_n]$ with $\Lambda = \operatorname{diag}(\lambda_1, \dots, \lambda_n)$:
$$A V = V \Lambda \implies A = V \Lambda V^{-1}.$$
In the eigenbasis, the complicated coupled transformation $A$ becomes a simple independent scaling along each axis. Taking the $k$-th power cancels every interior $V^{-1} V = I$:
$$A^k = V \Lambda^k V^{-1}, \qquad \Lambda^k = \operatorname{diag}(\lambda_1^k, \dots, \lambda_n^k).$$
For $A = \begin{pmatrix} 3 & 1 \\ 0 & 2 \end{pmatrix}$, computing $A^{10}$ reduces from 10 coupled matrix multiplications to raising two scalars: $3^{10} = 59{,}049$ and $2^{10} = 1{,}024$.
