'use strict';

const express = require('express');
const ctx = require('../context');
const config = require('../config');
const { getPool } = require('../lib/db');

const affiliate_managementRouter = require('./affiliate-management');
const { createApiLifecycleRouter } = require('./api-lifecycle');
const budget_managementRouter = require('./budget-management');
const business_opportunitiesRouter = require('./business-opportunities');
const chargebacksRouter = require('./chargebacks');
const commission_managementRouter = require('./commission-management');
const { createCommunicationArchitectureRouter } = require('./communication-architecture');
const { createContentRightsRouter } = require('./content-rights');
const contract_signaturesRouter = require('./contract-signatures');
const { createCostManagementRouter } = require('./cost-management');
const data_qualityRouter = require('./data-quality');
const { createDeveloperPlatformRouter } = require('./developer-platform');
const digital_productsRouter = require('./digital-products');
const { createDigitalTrustRouter } = require('./digital-trust');
const { createExaminationIntegrityRouter } = require('./examination-integrity');
const { createExpansionControlRouter } = require('./expansion-control');
const expense_managementRouter = require('./expense-management');
const { createExperimentationRouter } = require('./experimentation');
const financial_statementsRouter = require('./financial-statements');
const gift_cardsRouter = require('./gift-cards');
const { createIncidentManagementRouter } = require('./incident-management');
const { createInformationLifecycleRouter } = require('./information-lifecycle');
const { createInfrastructureCostsRouter } = require('./infrastructure-costs');
const { createIntegrationMarketplaceRouter } = require('./integration-marketplace');
const { createIntellectualPropertyRouter } = require('./intellectual-property');
const legal_case_managementRouter = require('./legal-case-management');
const { createLocalizationRouter } = require('./localization');
const loyalty_programmesRouter = require('./loyalty-programmes');
const { createMultiRegionRouter } = require('./multi-region');
const { createOfflineEngineRouter } = require('./offline-engine');
const { createOrganizationsRouter } = require('./organizations');
const platform_configurationRouter = require('./platform-configuration');
const { createPlatformExperimentationRouter } = require('./platform-experimentation');
const { createPlatformHealthRouter } = require('./platform-health');
const procurementRouter = require('./procurement');
const { createProfessionalAccreditationRouter } = require('./professional-accreditation');
const promotions_engineRouter = require('./promotions-engine');
const recommendation_feedbackRouter = require('./recommendation-feedback');
const refund_automationRouter = require('./refund-automation');
const { createResearchInnovationRouter } = require('./research-innovation');
const resource_licensingRouter = require('./resource-licensing');
const rfqRouter = require('./rfq');
const { createRulesEngineRouter } = require('./rules-engine');
const service_contractsRouter = require('./service-contracts');
const { createServiceLevelManagementRouter } = require('./service-level-management');
const service_packagesRouter = require('./service-packages');
const subscriptions_billingRouter = require('./subscriptions-billing');
const supplier_managementRouter = require('./supplier-management');
const tax_complianceRouter = require('./tax-compliance');
const { createTimetableOptimizationRouter } = require('./timetable-optimization');
const { createVirtualLaboratoriesRouter } = require('./virtual-laboratories');
const { createVulnerabilityManagementRouter } = require('./vulnerability-management');
const waitlist_managementRouter = require('./waitlist-management');

/**
 * Master route registrar for all 53 net-new ExpertHub API modules.
 * Injects live DB pool, ctx, and config into both factory routers and standalone routers.
 */
function registerAllExpertHubAdditions(app, deps = {}) {
  const resolveDb = () => deps.db || ctx.db || getPool();
  const v1 = express.Router();

  v1.use((req, _res, next) => {
    req.db = resolveDb();
    req.ctx = ctx;
    req.config = config;
    if (req.user && !req.tenantId) {
      req.tenantId = req.user.institution_id || req.user.organization_id || null;
    }
    next();
  });

  const db = resolveDb();
  const factoryDeps = { db, getDb: resolveDb, ctx, config };

  v1.use('/affiliate-management', affiliate_managementRouter);
  v1.use('/api-lifecycle', createApiLifecycleRouter(factoryDeps));
  v1.use('/budget-management', budget_managementRouter);
  v1.use('/business-opportunities', business_opportunitiesRouter);
  v1.use('/chargebacks', chargebacksRouter);
  v1.use('/commission-management', commission_managementRouter);
  v1.use('/communication-architecture', createCommunicationArchitectureRouter(factoryDeps));
  v1.use('/content-rights', createContentRightsRouter(factoryDeps));
  v1.use('/contract-signatures', contract_signaturesRouter);
  v1.use('/cost-management', createCostManagementRouter(factoryDeps));
  v1.use('/data-quality', data_qualityRouter);
  v1.use('/developer-platform', createDeveloperPlatformRouter(factoryDeps));
  v1.use('/digital-products', digital_productsRouter);
  v1.use('/digital-trust', createDigitalTrustRouter(factoryDeps));
  v1.use('/examination-integrity', createExaminationIntegrityRouter(factoryDeps));
  v1.use('/expansion-control', createExpansionControlRouter(factoryDeps));
  v1.use('/expense-management', expense_managementRouter);
  v1.use('/experimentation', createExperimentationRouter(factoryDeps));
  v1.use('/financial-statements', financial_statementsRouter);
  v1.use('/gift-cards', gift_cardsRouter);
  v1.use('/incident-management', createIncidentManagementRouter(factoryDeps));
  v1.use('/information-lifecycle', createInformationLifecycleRouter(factoryDeps));
  v1.use('/infrastructure-costs', createInfrastructureCostsRouter(factoryDeps));
  v1.use('/integration-marketplace', createIntegrationMarketplaceRouter(factoryDeps));
  v1.use('/intellectual-property', createIntellectualPropertyRouter(factoryDeps));
  v1.use('/legal-case-management', legal_case_managementRouter);
  v1.use('/localization', createLocalizationRouter(factoryDeps));
  v1.use('/loyalty-programmes', loyalty_programmesRouter);
  v1.use('/multi-region', createMultiRegionRouter(factoryDeps));
  v1.use('/offline-engine', createOfflineEngineRouter(factoryDeps));
  v1.use('/organizations', createOrganizationsRouter(factoryDeps));
  v1.use('/platform-configuration', platform_configurationRouter);
  v1.use('/platform-experimentation', createPlatformExperimentationRouter(factoryDeps));
  v1.use('/platform-health', createPlatformHealthRouter(factoryDeps));
  v1.use('/procurement', procurementRouter);
  v1.use('/professional-accreditation', createProfessionalAccreditationRouter(factoryDeps));
  v1.use('/promotions-engine', promotions_engineRouter);
  v1.use('/recommendation-feedback', recommendation_feedbackRouter);
  v1.use('/refund-automation', refund_automationRouter);
  v1.use('/research-innovation', createResearchInnovationRouter(factoryDeps));
  v1.use('/resource-licensing', resource_licensingRouter);
  v1.use('/rfq', rfqRouter);
  v1.use('/rules-engine', createRulesEngineRouter(factoryDeps));
  v1.use('/service-contracts', service_contractsRouter);
  v1.use('/service-level-management', createServiceLevelManagementRouter(factoryDeps));
  v1.use('/service-packages', service_packagesRouter);
  v1.use('/subscriptions-billing', subscriptions_billingRouter);
  v1.use('/supplier-management', supplier_managementRouter);
  v1.use('/tax-compliance', tax_complianceRouter);
  v1.use('/timetable-optimization', createTimetableOptimizationRouter(factoryDeps));
  v1.use('/virtual-laboratories', createVirtualLaboratoriesRouter(factoryDeps));
  v1.use('/vulnerability-management', createVulnerabilityManagementRouter(factoryDeps));
  v1.use('/waitlist-management', waitlist_managementRouter);

  app.use('/api/v1', v1);
}

module.exports = { registerAllExpertHubAdditions };
