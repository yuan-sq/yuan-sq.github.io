(() => {
    const vis = document.getElementById('visArt');
    const cv = document.getElementById('cvArt');
    if (typeof cvLens === 'function') cvLens(cv);
    if (typeof renderVisCover !== 'function') return;
    let lastSize = '';
    function resize() {
        const size = vis.clientWidth + 'x' + vis.clientHeight;
        if (vis.clientWidth && vis.clientHeight && size !== lastSize) {
            lastSize = size;
            renderVisCover(vis);
        }
    }
    resize();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(vis);
    else window.addEventListener('resize', resize);
})();
