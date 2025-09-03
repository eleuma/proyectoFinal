const User = require('../models/user.js');

exports.getAgents = async (req, res) => {
    const agents = await User.find({ role: 'agent' });
    res.render('dashboard_admin', { agents });
};

exports.createAgent = async (req, res) => {
    const { username, password } = req.body;
    const agent = new User({ username, password, role: 'agent' });
    await agent.save();
    res.redirect('/users');
};

exports.deleteAgent = async (req, res) => {
    const { id } = req.params;
    await User.findByIdAndDelete(id);
    res.redirect('/users');
};