// Driver verification page. No driver application model was shared, so the
// endpoints below are placeholders and the documents are auto-detected: every
// field that holds an http(s) link is shown as a document.
AdminVerification.init({
  type: 'driver',
  label: 'driver',
  endpoints: {
    list:    '/biharikisan/admin/driver-applications',
    detail:  function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id); },
    approve: function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id) + '/approve'; },
    reject:  function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id) + '/reject'; }
  },
  docFields: null
});
