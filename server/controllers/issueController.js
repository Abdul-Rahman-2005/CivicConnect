const Issue = require('../models/Issue');
const Municipality = require('../models/Municipality');
const User = require('../models/User');
const { createNotification, emitRealtimeEvent } = require('../utils/notificationService');
const { calculatePriorityWithContext } = require('../services/priorityEngine');
const { cache } = require('../services/cacheStore');
const { reverseGeocode } = require('../services/geocodeService');
const { manualLog } = require('../middleware/logger');
const { normalizeLocationName } = require('../utils/locationUtils');

// @desc    Report a new issue
// @route   POST /api/issues
// @access  Private (Citizen)
exports.reportIssue = async (req, res) => {
  try {
    const { category, description, lat, lng, address, accuracy } = req.body;
    const mediaUrl = req.file ? req.file.path : req.body.mediaUrl;
    const mediaPublicId = req.file ? req.file.filename : null;

    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    let geocoded = null;
    let failureReason = null;
    let isApproved = false;
    let municipality = null;

    // Step 1: Reverse geocode to extract structured address
    try {
      geocoded = await reverseGeocode(parsedLat, parsedLng);
    } catch (err) {
      failureReason = `Reverse geocoding failed: ${err.message}`;
    }

    if (!geocoded || (!geocoded.state && !geocoded.district)) {
      failureReason = failureReason || 'GPS jurisdiction verification failed: reverse geocode did not return valid state/district';
    }

    if (!failureReason) {
      // Step 2: State and District validation via database
      const State = require('../models/State');
      const District = require('../models/District');
      const escapeRegExp = (str) => str ? str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : '';

      const geocodedStateNorm = geocoded.state;
      const geocodedDistrictNorm = geocoded.district;

      const matchedState = await State.findOne({
        name: { $regex: new RegExp('^' + escapeRegExp(geocodedStateNorm) + '$', 'i') }
      });
      if (matchedState) {
        const districtValid = await District.findOne({
          stateName: matchedState.name,
          name: { $regex: new RegExp('^' + escapeRegExp(geocodedDistrictNorm) + '$', 'i') }
        });
        if (!districtValid) {
          console.warn(`[Assignment Warning] District "${geocodedDistrictNorm}" not matching official list for state "${geocodedStateNorm}"`);
        }
      }

      // Step 3: Find municipality — pincode-based lookup first
      if (geocoded.pincode) {
        municipality = await Municipality.findOne({
          pincodes: geocoded.pincode,
        });
      }

      // Fallback — try state+district+city match
      if (!municipality && geocoded.state && geocoded.district && geocoded.city) {
        municipality = await Municipality.findOne({
          state: geocoded.state,
          district: geocoded.district,
          city: geocoded.city,
        });
      }

      // Fallback — try state+district match
      if (!municipality && geocoded.state && geocoded.district) {
        municipality = await Municipality.findOne({
          state: geocoded.state,
          district: geocoded.district,
        });
      }

      // Fallback — polygon $geoIntersects lookup
      if (!municipality) {
        municipality = await Municipality.findOne({
          boundary: {
            $geoIntersects: {
              $geometry: {
                type: 'Point',
                coordinates: [parsedLng, parsedLat],
              },
            },
          },
        });
      }

      let muniUser = null;
      if (municipality && municipality.adminUser) {
        muniUser = await User.findById(municipality.adminUser);
      }

      // Fallback — Check directly in User collection for a registered municipality
      if (!muniUser && geocoded.state && geocoded.district && geocoded.city) {
        muniUser = await User.findOne({
          role: 'municipality',
          'location.state': geocoded.state,
          'location.district': geocoded.district,
          'location.city': geocoded.city,
        });

        if (muniUser) {
          // Sync Municipality document
          municipality = await Municipality.findOne({ adminUser: muniUser._id });
          if (!municipality) {
            municipality = await Municipality.create({
              name: muniUser.organizationName || muniUser.name,
              state: muniUser.location.state,
              district: muniUser.location.district,
              city: muniUser.location.city,
              adminUser: muniUser._id,
              pincodes: geocoded.pincode ? [geocoded.pincode] : [],
            });
          }
        }
      }

      // Fallback 2: district level municipality user
      if (!muniUser && geocoded.state && geocoded.district) {
        muniUser = await User.findOne({
          role: 'municipality',
          'location.state': geocoded.state,
          'location.district': geocoded.district,
        });
        if (muniUser) {
          municipality = await Municipality.findOne({ adminUser: muniUser._id });
          if (!municipality) {
            municipality = await Municipality.create({
              name: muniUser.organizationName || muniUser.name,
              state: muniUser.location.state,
              district: muniUser.location.district,
              city: muniUser.location.city,
              adminUser: muniUser._id,
              pincodes: geocoded.pincode ? [geocoded.pincode] : [],
            });
          }
        }
      }

      // Step 4: Verify Municipality Approval Status
      if (!municipality) {
        failureReason = 'Municipality validation failed: no municipality registered for this jurisdiction';
      } else if (!muniUser) {
        failureReason = 'Municipality validation failed: municipality document found but has no registered admin user';
      } else if (muniUser.approvalStatus !== 'approved') {
        failureReason = `Municipality approval validation failed: administrator account approval status is "${muniUser.approvalStatus}" (needs to be approved)`;
      } else if (muniUser.isActive !== true) {
        failureReason = 'Municipality status validation failed: administrator account is inactive/suspended';
      } else {
        isApproved = true;
      }
    }

    const isAssigned = !!(isApproved && municipality && municipality.adminUser);

    const debugInfo = {
      coordinates: [parsedLng, parsedLat],
      reverseGeocode: geocoded || {},
      state: geocoded ? geocoded.state : '',
      district: geocoded ? geocoded.district : '',
      municipality: municipality ? municipality.name : '',
      municipalityFound: !!municipality,
      municipalityApproved: isApproved,
      assignedMunicipality: municipality ? municipality._id : null,
      assignmentStatus: isAssigned ? 'Assigned' : 'Unassigned',
      failureReason: failureReason || '',
    };

    // Step 5: Create the issue
    const issue = await Issue.create({
      category,
      description,
      mediaUrl,
      mediaPublicId,
      mediaResourceType: req.file ? req.file.resource_type : 'image',
      location: {
        type: 'Point',
        coordinates: [parsedLng, parsedLat],
      },
      address,
      accuracy,
      reportedBy: req.user._id,
      assignedTo: isAssigned ? municipality.adminUser : null,
      assignedMunicipality: isAssigned ? municipality._id : null,
      assignmentStatus: isAssigned ? 'Assigned' : 'Unassigned',
      geocodedAddress: geocoded ? {
        state: geocoded.state,
        district: geocoded.district,
        city: geocoded.city,
        pincode: geocoded.pincode,
      } : undefined,
      assignmentDebug: debugInfo,
    });

    // Step 6: Notifications & logging based on assignment
    if (isAssigned) {
      // Notify the assigned municipality
      await createNotification({
        recipient: municipality.adminUser,
        sender: req.user._id,
        role: 'municipality',
        title: 'New Issue Assigned',
        message: `A new ${category} issue has been reported at ${address}.`,
        type: 'issue_assigned',
        priority: 'medium',
        relatedIssue: issue._id,
      });

      // Log assignment to ActivityLog
      await manualLog({
        user: req.user._id,
        role: req.user.role,
        action: 'Auto-Assigned Issue to Municipality',
        targetType: 'Issue',
        targetId: issue._id,
        metadata: debugInfo,
      });
    } else {
      // Notify Admins about the failure
      const admins = await User.find({ role: 'admin' }).select('_id');
      for (const admin of admins) {
        await createNotification({
          recipient: admin._id,
          sender: req.user._id,
          role: 'admin',
          title: 'Issue Assignment Failed',
          message: `A ${category} issue at "${address}" could not be assigned. Reason: ${failureReason || 'No matching municipality'}.`,
          type: 'unassigned_issue',
          priority: 'high',
          relatedIssue: issue._id,
        });
      }

      // No municipality found — notify Higher Authorities in the district/state
      const haFilter = {
        role: 'higher_authority',
        approvalStatus: 'approved',
        isActive: true,
      };
      if (geocoded && geocoded.state) haFilter['location.state'] = geocoded.state;
      if (geocoded && geocoded.district) haFilter['location.district'] = geocoded.district;

      const higherAuthorities = await User.find(haFilter).select('_id');

      for (const ha of higherAuthorities) {
        await createNotification({
          recipient: ha._id,
          sender: req.user._id,
          role: 'higher_authority',
          title: 'Unassigned Issue — No Municipality Found',
          message: `A ${category} issue at "${address}" could not be assigned to any municipality. Pincode: ${geocoded?.pincode || 'N/A'}, District: ${geocoded?.district || 'N/A'}.`,
          type: 'unassigned_issue',
          priority: 'high',
          relatedIssue: issue._id,
        });
      }

      // Log assignment failure
      await manualLog({
        user: req.user._id,
        role: req.user.role,
        action: 'Issue Assignment Failed',
        targetType: 'Issue',
        targetId: issue._id,
        metadata: debugInfo,
      });
    }

    // Calculate AI priority
    const aiPriority = await calculatePriorityWithContext(issue).catch(() => null);

    // Invalidate intelligence caches
    await cache.invalidate('intel:');

    // Realtime: broadcast new issue to dashboards and maps
    emitRealtimeEvent('issue:new', {
      _id: issue._id, category: issue.category, status: issue.status,
      address: issue.address, location: issue.location,
      assignmentStatus: issue.assignmentStatus,
      aiPriority: aiPriority ? aiPriority.priority : null,
    }, ['admin_global', 'platform_global']);

    res.status(201).json({
      success: true,
      data: issue,
      assignedToMunicipality: isAssigned ? municipality.name : 'Unassigned',
      assignmentStatus: issue.assignmentStatus,
    });
  } catch (err) {
    console.error('Report Issue Error:', err);
    res.status(500).json({ message: err.message || 'Failed to report issue' });
  }
};

// @desc    Get user's reported issues
// @route   GET /api/issues/my
// @access  Private (Citizen)
exports.getMyIssues = async (req, res) => {
  const issues = await Issue.find({ reportedBy: req.user._id, isDeleted: false }).sort(
    '-createdAt'
  );
  res.status(200).json({ success: true, count: issues.length, data: issues });
};

// @desc    Get assigned issues for Municipality
// @route   GET /api/issues/assigned
// @access  Private (Municipality)
exports.getAssignedIssues = async (req, res) => {
  try {
    const issues = await Issue.find({ assignedTo: req.user._id, isDeleted: false })
      .sort('-createdAt')
      .populate('reportedBy', 'name email');
    res.status(200).json({ success: true, count: issues.length, data: issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Update issue status
// @route   PATCH /api/issues/:id/status
// @access  Private (Municipality/Authority)
exports.updateStatus = async (req, res) => {
  try {
    const { status, comment } = req.body;
    const resolutionMedia = req.body.resolutionMedia || null;
    const issue = await Issue.findById(req.params.id);

    if (!issue) {
      return res.status(404).json({ message: 'Issue not found' });
    }

    if (!issue.assignedTo) {
      return res.status(400).json({ message: 'Issue is not assigned to a municipality' });
    }

    const isAssignee = issue.assignedTo.toString() === req.user._id.toString();
    const isElevated = req.user.role === 'higher_authority' || req.user.role === 'admin';
    if (!isAssignee && !isElevated) {
      return res.status(403).json({ message: 'Not authorized to update this issue' });
    }

    issue.status = status;
    if (status === 'Resolved') {
      issue.resolutionProof = {
        mediaUrl: req.file ? req.file.path : resolutionMedia,
        publicId: req.file ? req.file.filename : null,
        resourceType: req.file ? req.file.resource_type : 'image',
        timestamp: Date.now(),
        comments: comment,
      };
    }

    if (!Array.isArray(issue.history)) issue.history = [];
    issue.history.push({
      status,
      updatedBy: req.user._id,
      comment,
    });

    await issue.save();

    await createNotification({
      recipient: issue.reportedBy,
      sender: req.user._id,
      role: 'citizen',
      title: `Issue Status: ${status}`,
      message: `Your reported issue (${issue.category}) has been updated to "${status}". ${comment ? `Note: ${comment}` : ''}`,
      type: status === 'Resolved' ? 'issue_resolved' : 'issue_progress',
      priority: status === 'Resolved' ? 'medium' : 'low',
      relatedIssue: issue._id,
    });

    emitRealtimeEvent(
      'issue:update',
      {
        _id: issue._id,
        status: issue.status,
        category: issue.category,
        isEscalated: issue.isEscalated,
      },
      ['admin_global', 'platform_global', `user_${issue.reportedBy}`]
    );

    res.status(200).json({ success: true, data: issue });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message || 'Failed to update issue status' });
  }
};

// @desc    Delete an issue (Soft Delete)
// @route   DELETE /api/issues/:id
// @access  Private (Citizen/Admin)
exports.deleteIssue = async (req, res) => {
  const issue = await Issue.findById(req.params.id);

  if (!issue) {
    return res.status(404).json({ message: 'Issue not found' });
  }

  // Only owner or admin can delete
  if (issue.reportedBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Not authorized to delete this issue' });
  }

  // Business Rules
  if (issue.status === 'Resolved' && req.user.role !== 'admin') {
    return res.status(400).json({ message: 'Resolved issues cannot be deleted' });
  }

  if (issue.isEscalated && req.user.role !== 'admin') {
    return res.status(400).json({ message: 'Escalated issues are locked and cannot be deleted' });
  }

  issue.isDeleted = true;
  await issue.save();

  res.status(200).json({ success: true, message: 'Issue report removed' });
};

// @desc    Get issues for map visualization
// @route   GET /api/issues/map
// @access  Private
exports.getMapIssues = async (req, res) => {
  const { status, category, isEscalated } = req.query;
  
  let query = { isDeleted: false };

  if (status) query.status = status;
  if (category) query.category = category;
  if (isEscalated) query.isEscalated = isEscalated === 'true';

  if (req.user.role === 'municipality') {
    query.assignedTo = req.user._id;
  } else if (req.user.role === 'higher_authority') {
    const User = require('../models/User');
    const loc = req.user.location || {};
    const muniFilter = { role: 'municipality' };
    if (loc.state) muniFilter['location.state'] = normalizeLocationName(loc.state);
    if (loc.district) muniFilter['location.district'] = normalizeLocationName(loc.district);
    const munis = await User.find(muniFilter).select('_id');
    const muniIds = munis.map((m) => m._id);
    query.assignedTo = muniIds.length ? { $in: muniIds } : { $in: [] };
  }

  const issues = await Issue.find(query)
    .select('category status location address isEscalated createdAt')
    .sort('-createdAt');

  res.status(200).json({ success: true, data: issues });
};

// @desc    Get all issues (Admin/Authority)
// @route   GET /api/issues
// @access  Private (Admin/Authority)
exports.getAllIssues = async (req, res) => {
  try {
    const query = { isDeleted: false };

    if (req.user.role === 'higher_authority') {
      const User = require('../models/User');
      const loc = req.user.location || {};
      const muniFilter = { role: 'municipality' };
      if (loc.state) muniFilter['location.state'] = normalizeLocationName(loc.state);
      if (loc.district) muniFilter['location.district'] = normalizeLocationName(loc.district);
      const munis = await User.find(muniFilter).select('_id');
      const muniIds = munis.map((m) => m._id);
      query.assignedTo = muniIds.length ? { $in: muniIds } : { $in: [] };
    }

    const issues = await Issue.find(query)
      .populate('reportedBy', 'name email')
      .populate('assignedTo', 'name organizationName')
      .sort('-createdAt');

    res.status(200).json({ success: true, data: issues });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Get Impact Analytics
// @route   GET /api/issues/analytics
// @access  Private
exports.getImpactAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const role = req.user.role;

    let stats = {};

    if (role === 'citizen') {
      const total = await Issue.countDocuments({ reportedBy: userId, isDeleted: false });
      const resolved = await Issue.countDocuments({ reportedBy: userId, status: 'Resolved', isDeleted: false });
      const pending = await Issue.countDocuments({ reportedBy: userId, status: 'Pending', isDeleted: false });
      
      stats = {
        totalReports: total,
        resolvedReports: resolved,
        pendingReports: pending,
        resolutionRate: total > 0 ? ((resolved / total) * 100).toFixed(1) : 0,
        contributionScore: total * 10 + resolved * 20
      };
    } else if (role === 'municipality') {
      const base = { assignedTo: userId, isDeleted: false };
      const assigned = await Issue.countDocuments(base);
      const resolved = await Issue.countDocuments({ ...base, status: 'Resolved' });
      const pending = await Issue.countDocuments({ ...base, status: 'Pending' });
      const inProgress = await Issue.countDocuments({ ...base, status: 'In Progress' });
      const escalated = await Issue.countDocuments({ ...base, isEscalated: true });
      
      stats = {
        activeIssues: pending + inProgress,
        completedIssues: resolved,
        escalationCount: escalated,
        performanceScore: assigned > 0 ? Number(((resolved / assigned) * 100).toFixed(1)) : 0,
        pending,
        inProgress,
        total: assigned,
      };
    } else if (role === 'higher_authority' || role === 'admin') {
      const total = await Issue.countDocuments({ isDeleted: false });
      const resolved = await Issue.countDocuments({ status: 'Resolved', isDeleted: false });
      const escalated = await Issue.countDocuments({ isEscalated: true, isDeleted: false });
      
      stats = {
        totalPlatformIssues: total,
        resolvedIssues: resolved,
        escalatedIssues: escalated,
        resolutionEfficiency: total > 0 ? ((resolved / total) * 100).toFixed(1) : 0
      };
    }

    res.status(200).json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// @desc    Municipality performance stats (Performance tab)
// @route   GET /api/issues/stats/municipality
// @access  Private (Municipality)
exports.getMunicipalityStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const base = { assignedTo: userId, isDeleted: false };

    const [total, resolved, pending, inProgress, escalated, resolvedIssues] = await Promise.all([
      Issue.countDocuments(base),
      Issue.countDocuments({ ...base, status: 'Resolved' }),
      Issue.countDocuments({ ...base, status: 'Pending' }),
      Issue.countDocuments({ ...base, status: 'In Progress' }),
      Issue.countDocuments({ ...base, isEscalated: true }),
      Issue.find({ ...base, status: 'Resolved' }).select('createdAt updatedAt').lean(),
    ]);

    let totalHours = 0;
    let resolvedWithDuration = 0;
    for (const issue of resolvedIssues) {
      if (issue.createdAt && issue.updatedAt) {
        totalHours += (new Date(issue.updatedAt) - new Date(issue.createdAt)) / (1000 * 60 * 60);
        resolvedWithDuration += 1;
      }
    }

    const resolutionRate = total > 0 ? Number(((resolved / total) * 100).toFixed(1)) : 0;
    const avgResolutionHours =
      resolvedWithDuration > 0 ? Number((totalHours / resolvedWithDuration).toFixed(1)) : 0;
    const satisfactionScore =
      resolved > 0 ? Number(Math.min(5, 3.5 + resolutionRate / 50).toFixed(1)) : null;

    res.status(200).json({
      success: true,
      data: {
        total,
        resolved,
        pending,
        inProgress,
        escalated,
        resolutionRate,
        avgResolutionHours,
        satisfactionScore: satisfactionScore ?? '—',
        activeIssues: pending + inProgress,
        completedIssues: resolved,
        escalationCount: escalated,
        performanceScore: resolutionRate,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// @desc    Advanced issue search with filters
// @route   GET /api/issues/search
// @access  Private (Admin/Authority/Municipality)
exports.searchIssues = async (req, res) => {
  try {
    const { q, category, status, isEscalated, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const query = { isDeleted: false };

    if (q) {
      query.$or = [
        { address: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { category: { $regex: q, $options: 'i' } },
      ];
    }
    if (category) query.category = category;
    if (status) query.status = status;
    if (isEscalated === 'true') query.isEscalated = true;
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    if (req.user.role === 'municipality') query.assignedTo = req.user._id;
    if (req.user.role === 'citizen') query.reportedBy = req.user._id;
    if (req.user.role === 'higher_authority') {
      const User = require('../models/User');
      const loc = req.user.location || {};
      const muniFilter = { role: 'municipality' };
      if (loc.state) muniFilter['location.state'] = normalizeLocationName(loc.state);
      if (loc.district) muniFilter['location.district'] = normalizeLocationName(loc.district);
      const munis = await User.find(muniFilter).select('_id');
      const muniIds = munis.map((m) => m._id);
      query.assignedTo = muniIds.length ? { $in: muniIds } : { $in: [] };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [issues, total] = await Promise.all([
      Issue.find(query).populate('reportedBy', 'name').populate('assignedTo', 'name organizationName')
        .sort('-createdAt').skip(skip).limit(parseInt(limit)),
      Issue.countDocuments(query),
    ]);

    res.json({
      success: true, data: issues,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
