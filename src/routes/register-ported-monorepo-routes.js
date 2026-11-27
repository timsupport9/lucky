'use strict';

const { createVirtualLaboratoriesRouter } = require('./virtual-laboratories');
const { createExaminationIntegrityRouter } = require('./examination-integrity');
const { createTimetableOptimizationRouter } = require('./timetable-optimization');
const { createResearchInnovationRouter } = require('./research-innovation');
const { createProfessionalAccreditationRouter } = require('./professional-accreditation');
const { createIntellectualPropertyRouter } = require('./intellectual-property');
const { createContentRightsRouter } = require('./content-rights');
const { createDigitalTrustRouter } = require('./digital-trust');
const { createIncidentManagementRouter } = require('./incident-management');
const { createVulnerabilityManagementRouter } = require('./vulnerability-management');
const { createDeveloperPlatformRouter } = require('./developer-platform');
const { createIntegrationMarketplaceRouter } = require('./integration-marketplace');
const { createApiLifecycleRouter } = require('./api-lifecycle');
const { createExperimentationRouter } = require('./experimentation');
const { createPlatformExperimentationRouter } = require('./platform-experimentation');
const { createExpansionControlRouter } = require('./expansion-control');
const { createMultiRegionRouter } = require('./multi-region');
const { createInfrastructureCostsRouter } = require('./infrastructure-costs');
const { createCostManagementRouter } = require('./cost-management');
const { createInformationLifecycleRouter } = require('./information-lifecycle');
const { createCommunicationArchitectureRouter } = require('./communication-architecture');
const { createOfflineEngineRouter } = require('./offline-engine');
const { createLocalizationRouter } = require('./localization');
const { createOrganizationsRouter } = require('./organizations');
const { createServiceLevelManagementRouter } = require('./service-level-management');
const { createPlatformHealthRouter } = require('./platform-health');
const { createRulesEngineRouter } = require('./rules-engine');

/**
 * Mounts all 27 net-new ported monorepo domain routers onto your existing Express app.
 * Usage in server.js / app.js:
 *   const { registerPortedMonorepoRoutes } = require('./src/routes/register-ported-monorepo-routes');
 *   registerPortedMonorepoRoutes(app, { db });
 */
function registerPortedMonorepoRoutes(app, { db = null } = {}) {
  app.use('/api/v1/virtual-laboratories', createVirtualLaboratoriesRouter({ db }));
  app.use('/api/v1/examination-integrity', createExaminationIntegrityRouter({ db }));
  app.use('/api/v1/timetable-optimization', createTimetableOptimizationRouter({ db }));
  app.use('/api/v1/research-innovation', createResearchInnovationRouter({ db }));
  app.use('/api/v1/professional-accreditation', createProfessionalAccreditationRouter({ db }));
  app.use('/api/v1/intellectual-property', createIntellectualPropertyRouter({ db }));
  app.use('/api/v1/content-rights', createContentRightsRouter({ db }));
  app.use('/api/v1/digital-trust', createDigitalTrustRouter({ db }));
  app.use('/api/v1/incident-management', createIncidentManagementRouter({ db }));
  app.use('/api/v1/vulnerability-management', createVulnerabilityManagementRouter({ db }));
  app.use('/api/v1/developer-platform', createDeveloperPlatformRouter({ db }));
  app.use('/api/v1/integration-marketplace', createIntegrationMarketplaceRouter({ db }));
  app.use('/api/v1/api-lifecycle', createApiLifecycleRouter({ db }));
  app.use('/api/v1/experimentation', createExperimentationRouter({ db }));
  app.use('/api/v1/platform-experimentation', createPlatformExperimentationRouter({ db }));
  app.use('/api/v1/expansion-control', createExpansionControlRouter({ db }));
  app.use('/api/v1/multi-region', createMultiRegionRouter({ db }));
  app.use('/api/v1/infrastructure-costs', createInfrastructureCostsRouter({ db }));
  app.use('/api/v1/cost-management', createCostManagementRouter({ db }));
  app.use('/api/v1/information-lifecycle', createInformationLifecycleRouter({ db }));
  app.use('/api/v1/communication-architecture', createCommunicationArchitectureRouter({ db }));
  app.use('/api/v1/offline-engine', createOfflineEngineRouter({ db }));
  app.use('/api/v1/localization', createLocalizationRouter({ db }));
  app.use('/api/v1/organizations', createOrganizationsRouter({ db }));
  app.use('/api/v1/service-level-management', createServiceLevelManagementRouter({ db }));
  app.use('/api/v1/platform-health', createPlatformHealthRouter({ db }));
  app.use('/api/v1/rules-engine', createRulesEngineRouter({ db }));
}

module.exports = { registerPortedMonorepoRoutes };
