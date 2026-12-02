const pageHelper = require('../../../../../helper/page_helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const validate = require('../../../../../helper/validate.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');

Page({
	/**
	 * 页面的初始数据
	 */
	data: {
		formMobile: '',
		formPassword: '',
		showPassword: false
	},

	// 小眼睛：切换密码显示/隐藏
	bindEyeTap: function () {
		this.setData({
			showPassword: !this.data.showPassword
		});
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		ProjectBiz.initPage(this);

		if (options && options.retUrl)
			this.data.retUrl = decodeURIComponent(options.retUrl);
	},

	bindLoginTap: async function () {
		try {
			let data = this.data;

			// 数据校验
			let checkForm = {
				mobile: 'formMobile|must|len:11|name=手机号',
				password: 'formPassword|must|string|min:6|max:20|name=密码'
			};
			data = validate.check(data, checkForm, this);
			if (!data) return;

			let opts = {
				title: '登录中'
			}
			await cloudHelper.callCloudSumbit('passport/login_by_pwd', {
				mobile: this.data.formMobile,
				password: this.data.formPassword
			}, opts).then(result => {
				if (result && result.data && result.data.token) {
					PassportBiz.clearLogout();
					PassportBiz.setToken(result.data.token);

					let callback = () => {
						if (this.data.retUrl == 'back')
							wx.navigateBack();
						else if (this.data.retUrl)
							wx.redirectTo({ url: this.data.retUrl });
						else
							wx.reLaunch({ url: '../index/my_index' });
					}
					pageHelper.showSuccToast('登录成功', 1500, callback);
				}
			});
		} catch (err) {
			console.error(err);
		}
	},

	// 去注册
	bindRegTap: function () {
		let url = '../reg/my_reg';
		if (this.data.retUrl)
			url += '?retUrl=' + encodeURIComponent(this.data.retUrl);
		wx.redirectTo({ url });
	}
})