/* Clicking the name on the homepage shows it large, in kolam lettering, instead
   of reloading the page. */
(function () {
  const dialog = document.getElementById('kolam');
  const siteName = document.querySelector('.site-name');
  if (!dialog.showModal) return;

  siteName.addEventListener('click', function (event) {
    const opensNewTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (opensNewTab) return;
    event.preventDefault();
    dialog.showModal();
  });

  dialog.addEventListener('click', function (event) {
    const isBackdrop = event.target === dialog;
    if (isBackdrop || event.target.classList.contains('close')) dialog.close();
  });
})();
