const pageHelper = require('../../../../../helper/page_helper.js');
const helper = require('../../../../../helper/helper.js');
const cloudHelper = require('../../../../../helper/cloud_helper.js');
const validate = require('../../../../../helper/validate.js');
const ProjectBiz = require('../../../biz/project_biz.js');
const projectSetting = require('../../../public/project_setting.js');
const setting = require('../../../../../setting/setting.js');
const PassportBiz = require('../../../../../comm/biz/passport_biz.js');

Page({
	/**
	 * 页面的初始数据
	 */
	data: {
		isLoad: false,
		isEdit: false,
		showPassword: false,

		mobileCheck: setting.MOBILE_CHECK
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

		await this._loadDetail();
	},

	_loadDetail: async function (e) {
		// 已退出登录状态：不检测登录态，直接展示注册页
		if (PassportBiz.isLogout()) {
			this.setData({
				isLoad: true,

				fields: projectSetting.USER_FIELDS,

				formName: '',
				formMobile: '',
				formPassword: '',
				formForms: []
			});
			return;
		}

		let opts = {
			title: 'bar'
		}
		let user = await cloudHelper.callCloudData('passport/my_detail', {}, opts);
		if (user) {
			return wx.reLaunch({ url: '../index/my_index' });
		}

		this.setData({
			isLoad: true,

			fields: projectSetting.USER_FIELDS,

			formName: '',
			formMobile: '',
			formPassword: '',
			formForms: []
		});
	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady: function () {

	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: function () {

	},

	/**
	 * 生命周期函数--监听页面隐藏
	 */
	onHide: function () {

	},

	/**
	 * 生命周期函数--监听页面卸载
	 */
	onUnload: function () {

	},

	/**
	 * 页面相关事件处理函数--监听用户下拉动作
	 */
	onPullDownRefresh: async function () {
	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom: function () {

	},

	bindGetPhoneNumber: async function (e) {
		PassportBiz.getPhone(e, this);
	},


	bindSubmitTap: async function (e) {
		try {
			let data = this.data;

			// 数据校验（注册需密码）
			let checkForm = Object.assign({}, PassportBiz.CHECK_FORM, {
				password: 'formPassword|must|string|min:6|max:20|name=密码'
			});
			data = validate.check(data, checkForm, this);
			if (!data) return;

			let forms = this.selectComponent("#cmpt-form").getForms(true);
			if (!forms) return;
			data.forms = forms;
			data.userCheck = projectSetting.USER_REG_CHECK;

			let opts = {
				title: '提交中'
			}
			await cloudHelper.callCloudSumbit('passport/register', data, opts).then(result => {
				if (result && helper.isDefined(result.data.token) && result.data.token) {

					let callback = () => {
						if (this.data.retUrl == 'back')
							wx.navigateBack();
						else if (this.data.retUrl)
							wx.redirectTo({
								url: this.data.retUrl,
							})
						else
							wx.reLaunch({ url: '../index/my_index' });
					}
					PassportBiz.clearLogout();
					pageHelper.showSuccToast('注册成功', 1500, callback);
				}
			});
		} catch (err) {
			console.error(err);
		}
	}
})