

// Farmer verification page. Change the endpoints here if your admin API paths differ.
AdminVerification.init({
  type: 'farmer',
  label: 'farmer',
  endpoints: {
    list:    '/biharikisan/admin/applications',
    detail:  function (id) { return '/biharikisan/admin/applications/' + encodeURIComponent(id); },
    approve: function (id) { return '/biharikisan/admin/applications/' + encodeURIComponent(id) + '/approve'; },
    reject:  function (id) { return '/biharikisan/admin/applications/' + encodeURIComponent(id) + '/reject'; }
  },
  // Field names match the sellerApplication controller.
  docFields: [
    { key: 'aadharCard',       label: 'Aadhaar card' },
    { key: 'farmDocument',     label: 'Farm ownership document' },
    { key: 'farmerPhoto',      label: 'Farmer photograph' },
    { key: 'farmerHousePhoto', label: 'Farmer house photograph' }
  ]
});


        