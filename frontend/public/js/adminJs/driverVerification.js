AdminVerification.init({
  type: 'driver',
  label: 'driver',
  endpoints: {
    list:    '/biharikisan/admin/driver-applications',
    detail:  function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id); },
    approve: function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id) + '/approve'; },
    reject:  function (id) { return '/biharikisan/admin/driver-applications/' + encodeURIComponent(id) + '/reject'; }
  },
  docFields: [
    { key: 'drivingLicense.licenseImage', label: 'Driving licence' },
    { key: 'documents.aadhaarImage', label: 'Aadhaar card' },
    { key: 'documents.driverImage', label: 'Driver photo' }
  ]
});
