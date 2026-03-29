import { AfterViewInit, Component, ElementRef, OnInit, QueryList, Renderer2, ViewChild, ViewChildren } from '@angular/core';

declare const $: any;
const md: any = {
    misc: {
        navbar_menu_visible: 0,
        active_collapse: true,
        disabled_collapse_init: 0,
        sidebar_mini_active: true
    }
};

export class displaySetting {
    color: String;
    background_color: String;
    background_image: String;
    sidebar_mini: boolean;
    sidebar_image: boolean;
}

@Component({
    selector: 'app-fixedplugin',
    templateUrl: './fixedplugin.component.html',
    styleUrls: ['./fixedplugin.component.css']
})

export class FixedpluginComponent implements OnInit, AfterViewInit {

    @ViewChild('app-fixedplugin', { static: false }) button: any;
    @ViewChildren('activeColorSpan') activeColorSpans: QueryList<ElementRef>;
    @ViewChildren('activeBackgroundColorSpan') activeBackgroundColorSpan: QueryList<ElementRef>;
    @ViewChildren('activeImageSpan') activeImageSpan: QueryList<ElementRef>;
    isCheckedMini: boolean = false;
    isCheckedImg: boolean = false;

    constructor(private renderer: Renderer2) { }

    ngOnInit() {
        let $display = new displaySetting();
        let $background_image = "./assets/img/sidebar-1.jpg";
        // fixed plugin
        const $sidebar = $('.sidebar');
        const $sidebar_img_container = $sidebar.find('.sidebar-background');

        // $('.sidebar .sidebar-wrapper .nav li .nav-link i').each(function () {
        //     console.log($(this).data('color'));
        // });

        //
        const $full_page = $('.full-page');
        //
        const $sidebar_responsive = $('body > .navbar-collapse');
        const window_width = $(window).width();

        const fixed_plugin_open = $('.sidebar .sidebar-wrapper .nav li.active a p').html();

        if (window_width > 767 && fixed_plugin_open === 'Dashboard') {
            if ($('.fixed-plugin .dropdown').hasClass('show-dropdown')) {
                $('.fixed-plugin .dropdown').addClass('open');
            }

        }

        // check userSettings in localStorage is undefined or not
        const userSettings = JSON.parse(localStorage.getItem("userSettings"));
        userSettings ? $display = userSettings as displaySetting : "";
        userSettings ? userSettings.background_image ? $background_image = userSettings.background_image : "" : "";

        $('.fixed-plugin a').click(function (event) {
            // Alex: if we click on switch, stop propagation of the event,
            // so the dropdown will not be hide, otherwise we set the  section active
            if ($(this).hasClass('switch-trigger')) {
                if (event.stopPropagation) {
                    event.stopPropagation();
                } else if (window.event) {
                    window.event.cancelBubble = true;
                }
            }
        });

        // Menu Color Change
        $('.fixed-plugin .active-color span').click(function () {
            const $full_page_background = $('.full-page-background');

            $(this).siblings().removeClass('active');
            $(this).addClass('active');
            const new_color = $(this).data('color');
            $display.color = new_color;
            localStorage.setItem("userSettings", JSON.stringify($display));

            if ($sidebar.length !== 0) {
                $sidebar.attr('data-color', new_color);
            }

            if ($full_page.length !== 0) {
                $full_page.attr('filter-color', new_color);
            }

            if ($sidebar_responsive.length !== 0) {
                $sidebar_responsive.attr('data-color', new_color);
            }
        });

        // Background Color Click Change
        $('.fixed-plugin .background-color span').click(function () {
            $(this).siblings().removeClass('active');
            $(this).addClass('active');
            const new_color = $(this).data('color');

            if ($sidebar.length !== 0) {
                $sidebar.attr('data-background-color', new_color);

                $display.background_color = new_color;
                localStorage.setItem("userSettings", JSON.stringify($display));
            }
        });

        // Background Image Click Change
        $('.fixed-plugin .img-holder').click(function () {
            const $full_page_background = $('.full-page-background');

            $(this).parent('li').siblings().removeClass('active');
            $(this).parent('li').addClass('active');

            let new_image = $(this).find('img').attr('src');
            $display.background_image = new_image;
            localStorage.setItem("userSettings", JSON.stringify($display));

            if ($sidebar_img_container.length !== 0 && $('.switch-sidebar-image input:checked').length !== 0) {
                $sidebar_img_container.fadeOut('fast', function () {
                    $sidebar_img_container.css('background-image', 'url("' + new_image + '")');
                    $sidebar_img_container.fadeIn('fast');
                });
            }

            if ($full_page_background.length !== 0 && $('.switch-sidebar-image input:checked').length !== 0) {
                const new_image_full_page = $('.fixed-plugin li.active .img-holder').find('img').data('src');

                $full_page_background.fadeOut('fast', function () {
                    $full_page_background.css('background-image', 'url("' + new_image_full_page + '")');
                    $full_page_background.fadeIn('fast');
                });
            }

            if ($('.switch-sidebar-image input:checked').length === 0) {
                new_image = $('.fixed-plugin li.active .img-holder').find('img').attr('src');
                const new_image_full_page = $('.fixed-plugin li.active .img-holder').find('img').data('src');

                $sidebar_img_container.css('background-image', 'url("' + new_image + '")');
                $full_page_background.css('background-image', 'url("' + new_image_full_page + '")');
            }

            if ($sidebar_responsive.length !== 0) {
                $sidebar_responsive.css('background-image', 'url("' + new_image + '")');
            }
        });

        $('.switch-sidebar-image input').change(function () {
            const $full_page_background = $('.full-page-background');
            const $input = $(this);

            if ($input.is(':checked')) {
                if ($sidebar_img_container.length !== 0) {
                    $sidebar_img_container.fadeIn('fast');
                    $sidebar.attr('data-image', '#');

                    $sidebar_img_container.css('background-image', 'url("' + $background_image + '")');
                    $sidebar_img_container.fadeIn('fast');

                    $display.sidebar_image = true;
                    localStorage.setItem("userSettings", JSON.stringify($display));
                }

                if ($full_page_background.length !== 0) {
                    $full_page_background.fadeIn('fast');
                    $full_page.attr('data-image', '#');
                }

                const background_image = true;
            } else {
                if ($sidebar_img_container.length !== 0) {
                    $sidebar.removeAttr('data-image');
                    $sidebar_img_container.fadeOut('fast');

                    $display.sidebar_image = false;
                    localStorage.setItem("userSettings", JSON.stringify($display));
                }

                if ($full_page_background.length !== 0) {
                    $full_page.removeAttr('data-image', '#');
                    $full_page_background.fadeOut('fast');
                }

                const background_image = false;
            }
        });

        $('.switch-sidebar-mini input').change(function () {
            const $body = $('body');
            const $input = $(this);

            if ($input.is(':checked')) {
                $('body').addClass('sidebar-mini');
                $('.sidebar .collapse').css('height', 'auto');
                md.misc.sidebar_mini_active = true;
                $display.sidebar_mini = true;
                localStorage.setItem("userSettings", JSON.stringify($display));

            } else {
                setTimeout(function () {
                    $('body').removeClass('sidebar-mini');
                    md.misc.sidebar_mini_active = false;
                    $display.sidebar_mini = false;
                    localStorage.setItem("userSettings", JSON.stringify($display));
                }, 300);

            }

            // we simulate the window Resize so the charts will get updated in realtime.
            const simulateWindowResize = setInterval(function () {
                window.dispatchEvent(new Event('resize'));
            }, 180);

            // we stop the simulation of Window Resize after the animations are completed
            setTimeout(function () {
                clearInterval(simulateWindowResize);
            }, 1000);

        });
    }

    ngAfterViewInit() {
        const $sidebar = $('.sidebar');
        const $sidebar_img_container = $sidebar.find('.sidebar-background');

        let color = "rose";
        let background_color = "white";
        let background_image = "./assets/img/sidebar-1.jpg";
        let sidebar_image: boolean = false;
        let sidebar_mini: boolean = true;

        // get data from localStorage
        let userSettings = JSON.parse(localStorage.getItem("userSettings"));
        userSettings ? userSettings.color ? color = userSettings.color : "" : "";
        userSettings ? userSettings.background_color ? background_color = userSettings.background_color : "" : "";
        userSettings ? userSettings.sidebar_mini != undefined ? sidebar_mini = userSettings.sidebar_mini : "" : "";
        userSettings ? userSettings.sidebar_image != undefined ? sidebar_image = userSettings.sidebar_image : "" : "";
        userSettings ? userSettings.background_image ? background_image = userSettings.background_image : "" : "";

        // set active menu color
        this.activeColorSpans.forEach(span => {
            // Check or use the color value as needed
            const dataColor = span.nativeElement.getAttribute('data-color');
            if (color == dataColor) {
                this.renderer.addClass(span.nativeElement, 'active');
                $sidebar.attr('data-color', dataColor);
            }
        });

        // set background color active
        this.activeBackgroundColorSpan.forEach(span => {
            const bg_color = span.nativeElement.getAttribute('data-color');
            if (background_color == bg_color) {
                this.renderer.addClass(span.nativeElement, 'active');
                $sidebar.attr('data-background-color', bg_color);
            }
        })

        // set sidebar mini
        if (sidebar_mini) {
            $('body').addClass('sidebar-mini');
            $('.sidebar .collapse').css('height', 'auto');
            md.misc.sidebar_mini_active = true;
            this.isCheckedMini = sidebar_mini;

        } else {
            setTimeout(function () {
                $('body').removeClass('sidebar-mini');
                md.misc.sidebar_mini_active = false;
                this.isCheckedMini = sidebar_mini;
            }, 300);
        }

        // set sidebar image
        if (sidebar_image) {
            if ($sidebar_img_container.length !== 0) {
                $sidebar_img_container.fadeIn('fast');
                $sidebar.attr('data-image', '#');
                this.isCheckedImg = sidebar_image

                $sidebar_img_container.css('background-image', 'url("' + background_image + '")');
                $sidebar_img_container.fadeIn('fast');
            }
        } else {
            if ($sidebar_img_container.length !== 0) {
                $sidebar.removeAttr('data-image');
                $sidebar_img_container.fadeOut('fast');
                this.isCheckedImg = sidebar_image
            }
        }

        // set background image active
        this.activeImageSpan.forEach(li => {
            const bg_image = li.nativeElement.getAttribute('data-background');
            if (background_image == bg_image) {
                this.renderer.addClass(li.nativeElement, 'active');
            }
        })
    }

}
