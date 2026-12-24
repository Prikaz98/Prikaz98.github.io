const contents = document.getElementById('contents');
if (matchMedia('(max-width: 600px)').matches) contents.open = false;
function showContents() {
  if (location.hash === '#contents') contents.open = true;
}
window.addEventListener('hashchange', showContents);
showContents();
