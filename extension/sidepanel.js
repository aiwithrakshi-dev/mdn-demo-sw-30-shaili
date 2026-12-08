/*!
 * Shaili · Design & developed by mydesignnexus — https://www.mydesignnexus.in/
 * mydesignnexus
 */

document.getElementById('rewriteBtn').addEventListener('click', async () => {
  const apiBase = document.getElementById('apiBase').value.replace(/\/$/, '');
  const token = document.getElementById('token').value.trim();
  const brandId = Number(document.getElementById('brandId').value);
  const text = document.getElementById('draft').value.trim();
  const out = document.getElementById('result');
  out.style.display = 'block';
  out.textContent = 'Rewriting in brand voice...';
  try {
    const res = await fetch(`${apiBase}/api/v1/rewrite`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ brandId, channel: 'Instagram caption', text, variantCount: 1 }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Rewrite failed');
    const v = data.variants[0];
    out.textContent = `${v.text}\n\nScore: ${v.score.total}/100 (${v.score.band}) · Facts: ${v.factCheck.passed ? 'Passed' : 'Review needed'}`;
  } catch (err) {
    out.textContent = `Error: ${err.message}`;
  }
});
