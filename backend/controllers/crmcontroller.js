const mongoose = require('mongoose');
const Auth = require('../models/auth');
const Contact = require('../models/contact');
const Lead = require('../models/lead');
const Task = require('../models/task');
const { createHttpError } = require('../utils/helpers');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildOwnerScope(user, scope) {
  if (user.role === 'admin' && scope !== 'mine') {
    return {};
  }
  return { owner: user._id };
}

function assertCanAccess(doc, user) {
  if (!doc) {
    throw createHttpError(404, 'Record not found');
  }
  const isOwner = doc.owner && doc.owner.equals(user._id);
  if (!isOwner && user.role !== 'admin') {
    throw createHttpError(403, 'You are not authorized to access this record');
  }
}

function buildPaginationMeta(page, limit, totalCount) {
  const totalPages = Math.max(1, Math.ceil(totalCount / limit));
  return {
    page,
    limit,
    totalCount,
    totalPages,
    hasPrev: page > 1,
    hasNext: page < totalPages,
  };
}

async function resolveLinkedContact(contactId, user) {
  if (!contactId) return null;
  if (!mongoose.isValidObjectId(contactId)) {
    throw createHttpError(400, 'Invalid contact ID');
  }
  const contact = await Contact.findById(contactId);
  assertCanAccess(contact, user);
  return contact;
}

async function resolveLinkedLead(leadId, user) {
  if (!leadId) return null;
  if (!mongoose.isValidObjectId(leadId)) {
    throw createHttpError(400, 'Invalid lead ID');
  }
  const lead = await Lead.findById(leadId);
  assertCanAccess(lead, user);
  return lead;
}

/**
 * Return CRM dashboard KPIs, pipeline breakdown, and upcoming tasks.
 */
exports.getSummary = async (req, res, next) => {
  try {
    const scopeFilter = buildOwnerScope(req.user, req.query.scope);
    const todayStr = new Date().toISOString().slice(0, 10);

    const [
      totalContacts,
      activeContacts,
      allLeads,
      allTasks,
      upcomingTasks,
    ] = await Promise.all([
      Contact.countDocuments(scopeFilter),
      Contact.countDocuments({ ...scopeFilter, status: 'active' }),
      Lead.find(scopeFilter).select('title stage value priority createdAt'),
      Task.find(scopeFilter).select('status dueDate'),
      Task.find({ ...scopeFilter, status: { $ne: 'completed' } })
        .populate('relatedContact', 'name company')
        .populate('relatedLead', 'title stage')
        .sort({ dueDate: 1, createdAt: -1 })
        .limit(5),
    ]);

    const stageStats = Lead.STAGES.reduce((acc, stage) => {
      acc[stage] = { count: 0, value: 0 };
      return acc;
    }, {});

    let openPipelineValue = 0;
    let wonValue = 0;

    for (const lead of allLeads) {
      const stage = lead.stage || 'New';
      const val = Number(lead.value) || 0;
      if (stageStats[stage]) {
        stageStats[stage].count += 1;
        stageStats[stage].value += val;
      }
      if (stage === 'Won') {
        wonValue += val;
      } else if (stage !== 'Lost') {
        openPipelineValue += val;
      }
    }

    let pendingTasks = 0;
    let inProgressTasks = 0;
    let completedTasks = 0;
    let overdueTasks = 0;

    for (const task of allTasks) {
      if (task.status === 'completed') {
        completedTasks += 1;
      } else {
        if (task.status === 'in_progress') inProgressTasks += 1;
        else pendingTasks += 1;

        if (task.dueDate && task.dueDate < todayStr) {
          overdueTasks += 1;
        }
      }
    }

    res.json({
      success: true,
      data: {
        contacts: { total: totalContacts, active: activeContacts },
        leads: {
          total: allLeads.length,
          openPipelineValue,
          wonValue,
          stages: stageStats,
        },
        tasks: {
          total: allTasks.length,
          pending: pendingTasks,
          inProgress: inProgressTasks,
          completed: completedTasks,
          overdue: overdueTasks,
        },
        upcomingTasks,
      },
    });
  } catch (error) {
    next(error);
  }
};

/* =========================
 * CONTACTS
 * ========================= */

exports.getContacts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 8));
    const search = (req.query.search || '').trim();
    const source = (req.query.source || 'all').trim();
    const status = (req.query.status || 'all').trim();

    const conditions = [buildOwnerScope(req.user, req.query.scope)];
    if (source !== 'all') conditions.push({ source });
    if (status === 'active' || status === 'inactive') conditions.push({ status });

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({
        $or: [
          { name: pattern },
          { email: pattern },
          { phone: pattern },
          { company: pattern },
        ],
      });
    }

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [totalCount, contacts] = await Promise.all([
      Contact.countDocuments(filter),
      Contact.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        contacts,
        pagination: buildPaginationMeta(page, limit, totalCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getContactOptions = async (req, res, next) => {
  try {
    const filter = buildOwnerScope(req.user, req.query.scope);
    const contacts = await Contact.find(filter)
      .select('name email phone company')
      .sort({ name: 1 })
      .limit(200);

    res.json({
      success: true,
      data: { contacts },
    });
  } catch (error) {
    next(error);
  }
};

exports.getContactById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid contact ID');
    }

    const contact = await Contact.findById(id);
    assertCanAccess(contact, req.user);

    const scopeFilter = buildOwnerScope(req.user, req.query.scope);
    const [leads, tasks] = await Promise.all([
      Lead.find({ ...scopeFilter, contact: id }).sort({ createdAt: -1 }),
      Task.find({ ...scopeFilter, relatedContact: id })
        .populate('relatedLead', 'title stage')
        .sort({ status: 1, dueDate: 1 }),
    ]);

    res.json({
      success: true,
      data: { contact, leads, tasks },
    });
  } catch (error) {
    next(error);
  }
};

exports.createContact = async (req, res, next) => {
  try {
    const contact = await Contact.create({
      ...req.body,
      owner: req.user._id,
      ownerEmail: req.user.email,
    });

    res.status(201).json({
      success: true,
      message: 'Contact created successfully.',
      data: { contact },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid contact ID');
    }

    const contact = await Contact.findById(id);
    assertCanAccess(contact, req.user);

    Object.assign(contact, req.body);
    await contact.save();

    res.json({
      success: true,
      message: 'Contact updated successfully.',
      data: { contact },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid contact ID');
    }

    const contact = await Contact.findById(id);
    assertCanAccess(contact, req.user);

    await Promise.all([
      Contact.findByIdAndDelete(id),
      Lead.updateMany({ contact: id }, { $set: { contact: null } }),
      Task.updateMany({ relatedContact: id }, { $set: { relatedContact: null } }),
    ]);

    res.json({
      success: true,
      message: 'Contact deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/* =========================
 * LEADS & DEALS PIPELINE
 * ========================= */

exports.getLeads = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const search = (req.query.search || '').trim();
    const stage = (req.query.stage || 'all').trim();
    const priority = (req.query.priority || 'all').trim();

    const conditions = [buildOwnerScope(req.user, req.query.scope)];
    if (stage !== 'all') conditions.push({ stage });
    if (priority !== 'all') conditions.push({ priority });

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({
        $or: [
          { title: pattern },
          { contactName: pattern },
          { company: pattern },
          { email: pattern },
        ],
      });
    }

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [totalCount, leads] = await Promise.all([
      Lead.countDocuments(filter),
      Lead.find(filter)
        .populate('contact', 'name email phone company')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        leads,
        pagination: buildPaginationMeta(page, limit, totalCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getLeadOptions = async (req, res, next) => {
  try {
    const filter = buildOwnerScope(req.user, req.query.scope);
    const leads = await Lead.find(filter)
      .select('title stage company')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({
      success: true,
      data: { leads },
    });
  } catch (error) {
    next(error);
  }
};

exports.createLead = async (req, res, next) => {
  try {
    const { contact: contactId, ...rest } = req.body;
    const linkedContact = await resolveLinkedContact(contactId, req.user);

    const leadData = {
      ...rest,
      contact: linkedContact ? linkedContact._id : null,
      contactName: rest.contactName || linkedContact?.name || '',
      company: rest.company || linkedContact?.company || '',
      email: rest.email || linkedContact?.email || '',
      phone: rest.phone || linkedContact?.phone || '',
      owner: req.user._id,
      ownerEmail: req.user.email,
      activities: [
        {
          type: 'Stage Change',
          note: `Deal created in "${rest.stage || 'New'}" stage`,
          by: req.user.email,
        },
      ],
    };

    const created = await Lead.create(leadData);
    const lead = await Lead.findById(created._id).populate(
      'contact',
      'name email phone company'
    );

    res.status(201).json({
      success: true,
      message: 'Lead created successfully.',
      data: { lead },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid lead ID');
    }

    const lead = await Lead.findById(id);
    assertCanAccess(lead, req.user);

    const { contact: contactId, ...rest } = req.body;
    const previousStage = lead.stage;

    if (contactId !== undefined) {
      const linkedContact = await resolveLinkedContact(contactId, req.user);
      lead.contact = linkedContact ? linkedContact._id : null;
      if (linkedContact) {
        if (!rest.contactName) lead.contactName = linkedContact.name;
        if (!rest.company) lead.company = linkedContact.company;
        if (!rest.email) lead.email = linkedContact.email;
        if (!rest.phone) lead.phone = linkedContact.phone;
      }
    }

    Object.assign(lead, rest);

    if (rest.stage && rest.stage !== previousStage) {
      lead.activities.unshift({
        type: 'Stage Change',
        note: `Stage changed from "${previousStage}" to "${rest.stage}"`,
        by: req.user.email,
      });
    }

    await lead.save();
    const populated = await Lead.findById(lead._id).populate(
      'contact',
      'name email phone company'
    );

    res.json({
      success: true,
      message: 'Lead updated successfully.',
      data: { lead: populated },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateLeadStage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stage } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid lead ID');
    }

    const lead = await Lead.findById(id);
    assertCanAccess(lead, req.user);

    const previousStage = lead.stage;
    if (previousStage !== stage) {
      lead.stage = stage;
      lead.activities.unshift({
        type: 'Stage Change',
        note: `Moved from "${previousStage}" to "${stage}"`,
        by: req.user.email,
      });
      await lead.save();
    }

    const populated = await Lead.findById(lead._id).populate(
      'contact',
      'name email phone company'
    );

    res.json({
      success: true,
      message: `Deal moved to ${stage}.`,
      data: { lead: populated },
    });
  } catch (error) {
    next(error);
  }
};

exports.addLeadActivity = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { type, note } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid lead ID');
    }

    const lead = await Lead.findById(id);
    assertCanAccess(lead, req.user);

    lead.activities.unshift({
      type,
      note,
      by: req.user.email,
    });
    await lead.save();

    const populated = await Lead.findById(lead._id).populate(
      'contact',
      'name email phone company'
    );

    res.status(201).json({
      success: true,
      message: 'Activity logged.',
      data: { lead: populated },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid lead ID');
    }

    const lead = await Lead.findById(id);
    assertCanAccess(lead, req.user);

    await Promise.all([
      Lead.findByIdAndDelete(id),
      Task.updateMany({ relatedLead: id }, { $set: { relatedLead: null } }),
    ]);

    res.json({
      success: true,
      message: 'Lead deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/* =========================
 * FOLLOW-UP TASKS
 * ========================= */

exports.getTasks = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const search = (req.query.search || '').trim();
    const status = (req.query.status || 'all').trim();
    const priority = (req.query.priority || 'all').trim();
    const type = (req.query.type || 'all').trim();

    const conditions = [buildOwnerScope(req.user, req.query.scope)];
    if (status !== 'all') conditions.push({ status });
    if (priority !== 'all') conditions.push({ priority });
    if (type !== 'all') conditions.push({ type });

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      conditions.push({ $or: [{ title: pattern }, { description: pattern }] });
    }

    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [totalCount, tasks] = await Promise.all([
      Task.countDocuments(filter),
      Task.find(filter)
        .populate('relatedContact', 'name company')
        .populate('relatedLead', 'title stage')
        .sort({ status: 1, dueDate: 1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({
      success: true,
      data: {
        tasks,
        pagination: buildPaginationMeta(page, limit, totalCount),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.createTask = async (req, res, next) => {
  try {
    const { relatedContact, relatedLead, ...rest } = req.body;
    const [contactDoc, leadDoc] = await Promise.all([
      resolveLinkedContact(relatedContact, req.user),
      resolveLinkedLead(relatedLead, req.user),
    ]);

    const created = await Task.create({
      ...rest,
      relatedContact: contactDoc ? contactDoc._id : null,
      relatedLead: leadDoc ? leadDoc._id : null,
      owner: req.user._id,
      ownerEmail: req.user.email,
    });

    const task = await Task.findById(created._id)
      .populate('relatedContact', 'name company')
      .populate('relatedLead', 'title stage');

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid task ID');
    }

    const task = await Task.findById(id);
    assertCanAccess(task, req.user);

    const { relatedContact, relatedLead, ...rest } = req.body;

    if (relatedContact !== undefined) {
      const contactDoc = await resolveLinkedContact(relatedContact, req.user);
      task.relatedContact = contactDoc ? contactDoc._id : null;
    }
    if (relatedLead !== undefined) {
      const leadDoc = await resolveLinkedLead(relatedLead, req.user);
      task.relatedLead = leadDoc ? leadDoc._id : null;
    }

    Object.assign(task, rest);
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('relatedContact', 'name company')
      .populate('relatedLead', 'title stage');

    res.json({
      success: true,
      message: 'Task updated successfully.',
      data: { task: populated },
    });
  } catch (error) {
    next(error);
  }
};

exports.updateTaskStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid task ID');
    }

    const task = await Task.findById(id);
    assertCanAccess(task, req.user);

    task.status = status;
    await task.save();

    const populated = await Task.findById(task._id)
      .populate('relatedContact', 'name company')
      .populate('relatedLead', 'title stage');

    res.json({
      success: true,
      message: `Task marked as ${status.replace('_', ' ')}.`,
      data: { task: populated },
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      throw createHttpError(400, 'Invalid task ID');
    }

    const task = await Task.findById(id);
    assertCanAccess(task, req.user);

    await Task.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Task deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

/* =========================
 * CSV EXPORTS
 * ========================= */

function escapeCsvCell(value) {
  let str = value === null || value === undefined ? '' : String(value);
    if (/^(?:\s*[=+\-@]|[\t\r])/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  function toCsv(headers, rows) {
    const headerLine = headers.map(escapeCsvCell).join(',');
    const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
    return [headerLine, ...bodyLines].join('\r\n');
  }

  exports.exportContactsCsv = async (req, res, next) => {
    try {
      const filter = buildOwnerScope(req.user, req.query.scope);
      const contacts = await Contact.find(filter).sort({ createdAt: -1 }).lean();

      const csv = toCsv(
        ['Name', 'Email', 'Phone', 'Company', 'Job Title', 'Source', 'Status', 'Owner', 'Created At'],
        contacts.map((c) => [
          c.name,
          c.email,
          c.phone,
          c.company,
          c.jobTitle,
          c.source,
          c.status,
          c.ownerEmail,
          c.createdAt ? new Date(c.createdAt).toISOString() : '',
        ])
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="crm-contacts.csv"');
      res.send(csv);
    } catch (error) {
      next(error);
    }
  };

  exports.exportLeadsCsv = async (req, res, next) => {
    try {
      const filter = buildOwnerScope(req.user, req.query.scope);
      const leads = await Lead.find(filter).sort({ createdAt: -1 }).lean();

      const csv = toCsv(
        ['Deal Title', 'Contact Name', 'Company', 'Email', 'Phone', 'Value', 'Stage', 'Priority', 'Expected Close', 'Owner'],
        leads.map((l) => [
          l.title,
          l.contactName,
          l.company,
          l.email,
          l.phone,
          l.value,
          l.stage,
          l.priority,
          l.expectedCloseDate,
          l.ownerEmail,
        ])
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="crm-leads.csv"');
      res.send(csv);
    } catch (error) {
      next(error);
    }
  };

  /* =========================
   * PUBLIC LEAD CAPTURE
   * ========================= */

  /**
   * Capture an external customer inquiry without login and create a Contact + New Lead.
   */
  exports.submitPublicInquiry = async (req, res, next) => {
    try {
      const {
        name,
        email,
        phone,
        company,
        subject,
        estimatedBudget,
        source,
        message,
      } = req.body;

      const assignee =
        (await Auth.findOne({ role: 'admin', status: 'active' }).sort({ createdate: 1 })) ||
        (await Auth.findOne({ status: 'active' }).sort({ createdate: 1 }));

      if (!assignee) {
        throw createHttpError(
          503,
          'CRM is not ready to receive inquiries yet. Please try again later.'
        );
      }

      let contact = await Contact.findOne({ owner: assignee._id, email });
      if (!contact) {
        contact = await Contact.create({
          name,
          email,
          phone,
          company,
          source,
          status: 'active',
          notes: `Captured from public inquiry form: ${subject}`,
          owner: assignee._id,
          ownerEmail: assignee.email,
        });
      } else {
        let updated = false;
        if (!contact.phone && phone) {
          contact.phone = phone;
          updated = true;
        }
        if (!contact.company && company) {
          contact.company = company;
          updated = true;
        }
        if (updated) await contact.save();
      }

      const lead = await Lead.create({
        title: subject,
        contact: contact._id,
        contactName: name,
        company: company || contact.company,
        email,
        phone: phone || contact.phone,
        value: estimatedBudget || 0,
        stage: 'New',
        priority: (estimatedBudget || 0) >= 50000 ? 'high' : 'medium',
        notes: message,
        activities: [
          {
            type: 'Note',
            note: `Public Inquiry (${source}): ${message}`,
            by: email,
          },
        ],
        owner: assignee._id,
        ownerEmail: assignee.email,
      });

      res.status(201).json({
        success: true,
        message: 'Thank you! Your inquiry has been received by our CRM team.',
        data: {
          referenceId: lead._id.toString().slice(-6).toUpperCase(),
        },
      });
    } catch (error) {
      next(error);
    }
  };
