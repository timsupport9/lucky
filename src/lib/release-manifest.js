'use strict';

const crypto = require('crypto');
const { ValidationError } = require('./errors');

class ReleaseManifestBuilder {
  constructor() {
    this.manifests = [];
  }

  buildManifest({
    releaseTag,
    environment = 'production',
    wiringVersion = 'v13',
    latestMigration = '025',
    packagesIncluded = ['pkg1', 'pkg2', 'pkg3', 'pkg4', 'pkg5', 'pkg6', 'pkg7'],
    createdBy = 'release_bot'
  }) {
    if (!releaseTag) throw new ValidationError('releaseTag is required');
    const canonical = JSON.stringify({
      releaseTag: String(releaseTag),
      environment: String(environment),
      wiringVersion: String(wiringVersion),
      latestMigration: String(latestMigration),
      packagesIncluded
    });
    const artifactChecksum = crypto.createHash('sha256').update(canonical).digest('hex');

    const manifest = {
      id: `rel_${crypto.randomBytes(8).toString('hex')}`,
      releaseTag: String(releaseTag),
      environment: String(environment),
      wiringVersion: String(wiringVersion),
      latestMigration: String(latestMigration),
      packagesIncluded,
      artifactChecksum,
      status: 'verified',
      createdBy: String(createdBy),
      createdAt: new Date().toISOString()
    };

    this.manifests.push(manifest);
    return manifest;
  }

  listManifests() {
    return this.manifests.slice().reverse();
  }
}

const releaseManifestBuilder = new ReleaseManifestBuilder();

module.exports = {
  ReleaseManifestBuilder,
  releaseManifestBuilder
};
