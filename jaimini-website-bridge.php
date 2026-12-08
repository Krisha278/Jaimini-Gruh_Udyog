<?php
/**
 * Plugin Name: Jaimini Gruh Udyog Website Bridge
 * Description: Stores website order requests and customer reviews in WordPress.
 * Version: 1.0.0
 */
if (!defined('ABSPATH')) exit;

add_action('init', function () {
    register_post_type('jgu_order', [
        'labels' => ['name' => 'Website Orders', 'singular_name' => 'Website Order'],
        'public' => false, 'show_ui' => true, 'show_in_rest' => false,
        'supports' => ['title', 'editor'], 'menu_icon' => 'dashicons-cart',
    ]);
    register_post_type('jgu_review', [
        'labels' => ['name' => 'Customer Reviews', 'singular_name' => 'Customer Review'],
        'public' => false, 'show_ui' => true, 'show_in_rest' => false,
        'supports' => ['title', 'editor'], 'menu_icon' => 'dashicons-star-filled',
    ]);
});

add_action('rest_api_init', function () {
    register_rest_route('jgu/v1', '/orders', [
        'methods' => 'POST', 'callback' => 'jgu_save_order',
        'permission_callback' => '__return_true',
    ]);
    register_rest_route('jgu/v1', '/reviews', [
        'methods' => 'POST', 'callback' => 'jgu_save_review',
        'permission_callback' => '__return_true',
    ]);
});

function jgu_save_order(WP_REST_Request $request) {
    $data = $request->get_json_params();
    if (empty($data['customer']['name']) || empty($data['customer']['phone']) || empty($data['items']) || !is_array($data['items'])) {
        return new WP_Error('jgu_invalid_order', 'Please provide customer details and at least one item.', ['status' => 400]);
    }
    $name = sanitize_text_field($data['customer']['name']);
    $items = [];
    foreach (array_slice($data['items'], 0, 60) as $item) {
        $items[] = [
            'name' => sanitize_text_field($item['name'] ?? ''),
            'category' => sanitize_text_field($item['category'] ?? ''),
            'size' => sanitize_text_field($item['size'] ?? ''),
            'qty' => max(1, min(99, absint($item['qty'] ?? 1))),
        ];
    }
    $customer = [
        'name' => $name,
        'phone' => sanitize_text_field($data['customer']['phone']),
        'fulfilment' => sanitize_text_field($data['customer']['fulfilment'] ?? 'Pickup'),
        'address' => sanitize_textarea_field($data['customer']['address'] ?? ''),
        'note' => sanitize_textarea_field($data['customer']['note'] ?? ''),
    ];
    $content = "Customer details:\n" . wp_json_encode($customer, JSON_PRETTY_PRINT) . "\n\nItems:\n" . wp_json_encode($items, JSON_PRETTY_PRINT);
    $id = wp_insert_post(['post_type'=>'jgu_order','post_status'=>'private','post_title'=>'Order - '.$name.' - '.current_time('Y-m-d H:i'),'post_content'=>$content], true);
    if (is_wp_error($id)) return $id;
    return new WP_REST_Response(['success'=>true,'order_id'=>$id], 201);
}

function jgu_save_review(WP_REST_Request $request) {
    $data = $request->get_json_params();
    $name = sanitize_text_field($data['name'] ?? '');
    $review = sanitize_textarea_field($data['review'] ?? '');
    $rating = absint($data['rating'] ?? 0);
    if (!$name || !$review || $rating < 1 || $rating > 5) {
        return new WP_Error('jgu_invalid_review', 'Please provide a name, review and rating from 1 to 5.', ['status'=>400]);
    }
    $id = wp_insert_post([
        'post_type'=>'jgu_review', 'post_status'=>'pending',
        'post_title'=>$name.' - '.$rating.'/5',
        'post_content'=>$review."\n\nRating: ".$rating."/5",
    ], true);
    if (is_wp_error($id)) return $id;
    return new WP_REST_Response(['success'=>true,'review_id'=>$id,'status'=>'pending'], 201);
}
