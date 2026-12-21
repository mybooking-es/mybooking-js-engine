// eslint-disable-next-line no-undef
define('journeyService', ['jquery', 'commonServices'], function($, commonServices) {
  /**
   * The customer journey of a reservation (mybooking E73-F01): phases, steps with their status, the
   * current action and the notice. The server prepares everything (texts in the customer language too);
   * the page only paints it.
   *
   * Older servers do not have the endpoint (404): the caller keeps the page as it was.
   */
  const journeyService = {
    /**
     * Load the journey
     *
     * @param {string} freeAccessId The reservation free access id
     * @param {string} language The customer language
     * @return {jqXHR} The request (done with the journey)
     */
    load: function(freeAccessId, language) {
      let url = commonServices.URL_PREFIX + '/api/booking/frontend/booking/' +
                encodeURIComponent(freeAccessId) + '/journey';
      if (language) {
        url += '?lang=' + encodeURIComponent(language);
      }
      // The api key in the header, not in the URL (it would stay in the server logs)
      const headers = {};
      if (commonServices.apiKey && commonServices.apiKey !== '') {
        headers['X-Api-Key'] = commonServices.apiKey;
      }
      return $.ajax({
        type: 'GET',
        url: url,
        dataType: 'json',
        headers: headers,
        crossDomain: true,
      });
    },

    /**
     * The steps of the journey by their code (data, documents, signature, payment, deposit, pickup, return)
     *
     * @param {object} journey The journey (or null)
     * @return {object} The steps by code (empty without journey)
     */
    stepsByCode: function(journey) {
      const steps = {};
      if (!journey || !journey.phases) {
        return steps;
      }
      journey.phases.forEach(function(phase) {
        (phase.steps || []).forEach(function(step) {
          steps[step.code] = step;
        });
      });
      return steps;
    },
  };

  return journeyService;
});
