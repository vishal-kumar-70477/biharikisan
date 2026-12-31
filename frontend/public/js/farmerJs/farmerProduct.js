(() => {
  const form = document.getElementById('puForm');
  const message = document.getElementById('puFormMsg');
  const reset = CropListings.setupPicker(form, 'pu');
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!CropListings.validDescription(form)) return;
    BkLoading.run(document.getElementById('puSubmitBtn'), 'Uploading', async () => {
      message.hidden = true;
      try {
        await CropListings.request('upload-Products', 'POST', CropListings.cropData(form));
        reset();
        CropListings.showMessage(message, 'Your crop is listed.');
        CropListings.load();
      } catch (error) {
        CropListings.showMessage(message, error.message, true);
      }
      message.scrollIntoView({ block: 'nearest' });
    });
  });

  document.getElementById('puRefreshBtn').onclick = event =>
    BkLoading.run(event.currentTarget, 'Refreshing', CropListings.load);
  CropListings.init(crops => {
    document.getElementById('puCount').textContent = '(' + crops.length + ')';
    CropListings.showRows(crops.slice().reverse());
  });
})();
