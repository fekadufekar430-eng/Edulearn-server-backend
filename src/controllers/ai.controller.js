const aiService = require('../services/ai.service');

exports.status = async (req, res) => {
  const data = await aiService.getStatus();
  res.json({ success: true, data });
};

exports.listConversations = async (req, res) => {
  const data = await aiService.listConversations(req.user, {
    q: req.query.q,
    limit: req.query.limit,
  });
  res.json({ success: true, data });
};

exports.getConversation = async (req, res) => {
  const data = await aiService.getConversationDetail(req.params.conversationId, req.user);
  res.json({ success: true, data });
};

exports.updateConversation = async (req, res) => {
  const data = await aiService.updateConversation(
    req.params.conversationId,
    req.body,
    req.user
  );
  res.json({ success: true, data });
};

exports.deleteConversation = async (req, res) => {
  const data = await aiService.deleteConversation(req.params.conversationId, req.user);
  res.json({ success: true, data });
};

exports.chat = async (req, res) => {
  const data = await aiService.chat(req.body, req.user);
  res.json({ success: true, data });
};